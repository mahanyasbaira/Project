import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/database';
import { rateLimiters, isRateLimited, formatRateLimitError } from '@/lib/rate-limit';
import { parse } from 'csv-parse';
import crypto from 'crypto';

// Admin authentication middleware
function verifyAdminAuth(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  const adminSecret = process.env.ADMIN_SECRET;
  
  if (!adminSecret) {
    console.error('ADMIN_SECRET not configured');
    return false;
  }
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }
  
  const token = authHeader.substring(7);
  return token === adminSecret;
}

export async function POST(request: NextRequest) {
  try {
    // Verify admin authentication
    if (!verifyAdminAuth(request)) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized',
        message: 'Admin authentication required',
      }, { status: 401 });
    }

    // Get client IP for rate limiting
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';
    
    // Check admin rate limits
    try {
      await rateLimiters.admin.checkLimit(ip);
    } catch (error) {
      if (isRateLimited(error)) {
        return NextResponse.json(formatRateLimitError(error), { status: 429 });
      }
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const year = formData.get('year') as string;
    const category = formData.get('category') as string || 'engineering';
    const clearExisting = formData.get('clear_existing') === 'true';
    
    if (!file) {
      return NextResponse.json({
        success: false,
        error: 'No file provided',
      }, { status: 400 });
    }

    if (!year || !/^\d{4}$/.test(year)) {
      return NextResponse.json({
        success: false,
        error: 'Valid year (YYYY) is required',
      }, { status: 400 });
    }

    const db = getDatabase();
    
    // Clear existing data if requested
    if (clearExisting) {
      await db.query('DELETE FROM colleges WHERE nirf_year = $1', [parseInt(year)]);
    }

    // Parse CSV file
    const csvContent = await file.text();
    const records: any[] = [];
    
    return new Promise((resolve) => {
      parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      }, async (err, data) => {
        if (err) {
          resolve(NextResponse.json({
            success: false,
            error: 'CSV parsing failed',
            details: err.message,
          }, { status: 400 }));
          return;
        }

        const colleges: any[] = [];
        const errors: string[] = [];
        let processedCount = 0;
        let successCount = 0;

        for (const record of data) {
          processedCount++;
          
          try {
            // Map CSV columns to our schema
            // Adjust these mappings based on actual NIRF CSV structure
            const college = {
              name: record.institute_name || record.name || record.college_name,
              program: record.program || record.course || 'B.Tech',
              city: record.city || record.location,
              state: record.state,
              nirf_rank: record.rank ? parseInt(record.rank) : null,
              nirf_year: parseInt(year),
              fees_range: record.fees || record.fee_range || 'Not specified',
              official_url: record.website || record.url || record.official_website || '',
            };

            // Validate required fields
            if (!college.name) {
              errors.push(`Row ${processedCount}: Missing institute name`);
              continue;
            }

            if (!college.state) {
              errors.push(`Row ${processedCount}: Missing state for ${college.name}`);
              continue;
            }

            colleges.push(college);
            successCount++;

          } catch (error: any) {
            errors.push(`Row ${processedCount}: ${error.message}`);
          }
        }

        try {
          // Bulk insert colleges
          if (colleges.length > 0) {
            await db.bulkInsertColleges(colleges);
          }

          // Log the import
          await db.query(
            'INSERT INTO admin_logs (action, details) VALUES ($1, $2)',
            [
              'nirf_data_import',
              JSON.stringify({
                year: parseInt(year),
                category,
                total_processed: processedCount,
                successful_imports: successCount,
                errors_count: errors.length,
                clear_existing: clearExisting,
                imported_at: new Date().toISOString(),
                ip_address: ip,
              })
            ]
          );

          resolve(NextResponse.json({
            success: true,
            data: {
              total_processed: processedCount,
              successful_imports: successCount,
              errors_count: errors.length,
              errors: errors.slice(0, 10), // Return first 10 errors
              year: parseInt(year),
              category,
            },
            message: `Successfully imported ${successCount} colleges for ${year}`,
          }));

        } catch (dbError: any) {
          console.error('Database import error:', dbError);
          resolve(NextResponse.json({
            success: false,
            error: 'Database import failed',
            details: dbError.message,
            partial_data: {
              processed: processedCount,
              prepared: successCount,
            },
          }, { status: 500 }));
        }
      });
    });

  } catch (error: any) {
    console.error('NIRF import error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Import failed',
    }, { status: 500 });
  }
}

// Get import status and history
export async function GET(request: NextRequest) {
  try {
    // Verify admin authentication
    if (!verifyAdminAuth(request)) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized',
      }, { status: 401 });
    }

    const db = getDatabase();
    
    // Get college counts by year
    const collegeStats = await db.query(`
      SELECT 
        nirf_year,
        COUNT(*) as total_colleges,
        COUNT(DISTINCT state) as states_covered,
        MIN(nirf_rank) as best_rank,
        MAX(nirf_rank) as worst_rank
      FROM colleges 
      WHERE nirf_year IS NOT NULL
      GROUP BY nirf_year 
      ORDER BY nirf_year DESC
    `);

    // Get recent import logs
    const importLogs = await db.query(`
      SELECT 
        created_at,
        details
      FROM admin_logs 
      WHERE action = 'nirf_data_import'
      ORDER BY created_at DESC 
      LIMIT 10
    `);

    return NextResponse.json({
      success: true,
      data: {
        college_stats: collegeStats.rows,
        recent_imports: importLogs.rows,
        total_colleges: await db.query('SELECT COUNT(*) as count FROM colleges')
          .then(result => parseInt(result.rows[0].count)),
      },
    });

  } catch (error: any) {
    console.error('Import status error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
    }, { status: 500 });
  }
}

// Delete data for a specific year
export async function DELETE(request: NextRequest) {
  try {
    // Verify admin authentication
    if (!verifyAdminAuth(request)) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized',
      }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const year = searchParams.get('year');
    
    if (!year || !/^\d{4}$/.test(year)) {
      return NextResponse.json({
        success: false,
        error: 'Valid year (YYYY) parameter required',
      }, { status: 400 });
    }

    const db = getDatabase();
    
    // Count records to be deleted
    const countResult = await db.query(
      'SELECT COUNT(*) as count FROM colleges WHERE nirf_year = $1',
      [parseInt(year)]
    );
    
    const recordCount = parseInt(countResult.rows[0].count);
    
    if (recordCount === 0) {
      return NextResponse.json({
        success: false,
        error: `No records found for year ${year}`,
      }, { status: 404 });
    }

    // Delete records
    await db.query('DELETE FROM colleges WHERE nirf_year = $1', [parseInt(year)]);

    // Log the deletion
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';
    
    await db.query(
      'INSERT INTO admin_logs (action, details) VALUES ($1, $2)',
      [
        'nirf_data_deletion',
        JSON.stringify({
          year: parseInt(year),
          records_deleted: recordCount,
          deleted_at: new Date().toISOString(),
          ip_address: ip,
        })
      ]
    );

    return NextResponse.json({
      success: true,
      message: `Deleted ${recordCount} records for year ${year}`,
      records_deleted: recordCount,
    });

  } catch (error: any) {
    console.error('NIRF deletion error:', error);
    
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
    }, { status: 500 });
  }
}
