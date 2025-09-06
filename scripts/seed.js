const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse');

// Sample NIRF 2024 data structure for seeding
const sampleColleges = [
  {
    name: "Indian Institute of Technology Madras",
    program: "B.Tech",
    city: "Chennai",
    state: "Tamil Nadu",
    nirf_rank: 1,
    nirf_year: 2024,
    fees_range: "2-3 Lakhs",
    official_url: "https://www.iitm.ac.in"
  },
  {
    name: "Indian Institute of Technology Delhi",
    program: "B.Tech",
    city: "New Delhi",
    state: "Delhi",
    nirf_rank: 2,
    nirf_year: 2024,
    fees_range: "2-3 Lakhs",
    official_url: "https://www.iitd.ac.in"
  },
  {
    name: "Indian Institute of Technology Bombay",
    program: "B.Tech",
    city: "Mumbai",
    state: "Maharashtra",
    nirf_rank: 3,
    nirf_year: 2024,
    fees_range: "2-3 Lakhs",
    official_url: "https://www.iitb.ac.in"
  },
  {
    name: "Indian Institute of Technology Kanpur",
    program: "B.Tech",
    city: "Kanpur",
    state: "Uttar Pradesh",
    nirf_rank: 4,
    nirf_year: 2024,
    fees_range: "2-3 Lakhs",
    official_url: "https://www.iitk.ac.in"
  },
  {
    name: "Indian Institute of Technology Kharagpur",
    program: "B.Tech",
    city: "Kharagpur",
    state: "West Bengal",
    nirf_rank: 5,
    nirf_year: 2024,
    fees_range: "2-3 Lakhs",
    official_url: "https://www.iitkgp.ac.in"
  },
  {
    name: "Indian Institute of Technology Roorkee",
    program: "B.Tech",
    city: "Roorkee",
    state: "Uttarakhand",
    nirf_rank: 6,
    nirf_year: 2024,
    fees_range: "2-3 Lakhs",
    official_url: "https://www.iitr.ac.in"
  },
  {
    name: "Indian Institute of Technology Guwahati",
    program: "B.Tech",
    city: "Guwahati",
    state: "Assam",
    nirf_rank: 7,
    nirf_year: 2024,
    fees_range: "2-3 Lakhs",
    official_url: "https://www.iitg.ac.in"
  },
  {
    name: "Indian Institute of Technology Hyderabad",
    program: "B.Tech",
    city: "Hyderabad",
    state: "Telangana",
    nirf_rank: 8,
    nirf_year: 2024,
    fees_range: "2-3 Lakhs",
    official_url: "https://www.iith.ac.in"
  },
  {
    name: "National Institute of Technology Tiruchirappalli",
    program: "B.Tech",
    city: "Tiruchirappalli",
    state: "Tamil Nadu",
    nirf_rank: 9,
    nirf_year: 2024,
    fees_range: "1-2 Lakhs",
    official_url: "https://www.nitt.edu"
  },
  {
    name: "Indian Institute of Technology Indore",
    program: "B.Tech",
    city: "Indore",
    state: "Madhya Pradesh",
    nirf_rank: 10,
    nirf_year: 2024,
    fees_range: "2-3 Lakhs",
    official_url: "https://www.iiti.ac.in"
  },
  {
    name: "Indian Institute of Science Bangalore",
    program: "B.Tech (Research)",
    city: "Bangalore",
    state: "Karnataka",
    nirf_rank: 1,
    nirf_year: 2024,
    fees_range: "1-2 Lakhs",
    official_url: "https://www.iisc.ac.in"
  },
  {
    name: "Vellore Institute of Technology",
    program: "B.Tech",
    city: "Vellore",
    state: "Tamil Nadu",
    nirf_rank: 15,
    nirf_year: 2024,
    fees_range: "5-10 Lakhs",
    official_url: "https://www.vit.ac.in"
  },
  {
    name: "Birla Institute of Technology and Science Pilani",
    program: "B.E./B.Tech",
    city: "Pilani",
    state: "Rajasthan",
    nirf_rank: 25,
    nirf_year: 2024,
    fees_range: "15-20 Lakhs",
    official_url: "https://www.bits-pilani.ac.in"
  },
  {
    name: "Indian Institute of Information Technology Hyderabad",
    program: "B.Tech",
    city: "Hyderabad",
    state: "Telangana",
    nirf_rank: 30,
    nirf_year: 2024,
    fees_range: "5-8 Lakhs",
    official_url: "https://www.iiit.ac.in"
  },
  {
    name: "Delhi Technological University",
    program: "B.Tech",
    city: "New Delhi",
    state: "Delhi",
    nirf_rank: 35,
    nirf_year: 2024,
    fees_range: "3-5 Lakhs",
    official_url: "https://www.dtu.ac.in"
  }
];

// Additional programs and colleges
const additionalPrograms = [
  {
    name: "All India Institute of Medical Sciences Delhi",
    program: "MBBS",
    city: "New Delhi",
    state: "Delhi",
    nirf_rank: 1,
    nirf_year: 2024,
    fees_range: "1-2 Lakhs",
    official_url: "https://www.aiims.edu"
  },
  {
    name: "Christian Medical College Vellore",
    program: "MBBS",
    city: "Vellore",
    state: "Tamil Nadu",
    nirf_rank: 2,
    nirf_year: 2024,
    fees_range: "5-8 Lakhs",
    official_url: "https://www.cmch-vellore.edu"
  },
  {
    name: "Indian Statistical Institute Kolkata",
    program: "B.Stat/B.Math",
    city: "Kolkata",
    state: "West Bengal",
    nirf_rank: 5,
    nirf_year: 2024,
    fees_range: "1-2 Lakhs",
    official_url: "https://www.isical.ac.in"
  },
  {
    name: "St. Stephen's College",
    program: "B.A./B.Sc.",
    city: "New Delhi",
    state: "Delhi",
    nirf_rank: 1,
    nirf_year: 2024,
    fees_range: "50K-1 Lakh",
    official_url: "https://www.ststephens.edu"
  },
  {
    name: "Hindu College",
    program: "B.A./B.Sc./B.Com",
    city: "New Delhi",
    state: "Delhi",
    nirf_rank: 2,
    nirf_year: 2024,
    fees_range: "30K-50K",
    official_url: "https://www.hinducollege.ac.in"
  }
];

async function seed() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });

  try {
    console.log('🌱 Seeding database with sample NIRF data...');
    
    const allColleges = [...sampleColleges, ...additionalPrograms];
    
    // Clear existing data
    await pool.query('TRUNCATE TABLE colleges RESTART IDENTITY CASCADE');
    
    // Insert colleges
    for (const college of allColleges) {
      await pool.query(
        `INSERT INTO colleges (name, program, city, state, nirf_rank, nirf_year, fees_range, official_url) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          college.name,
          college.program,
          college.city,
          college.state,
          college.nirf_rank,
          college.nirf_year,
          college.fees_range,
          college.official_url
        ]
      );
    }
    
    console.log(`✅ Successfully seeded ${allColleges.length} colleges`);
    
    // Verify the seeding
    const result = await pool.query('SELECT COUNT(*) FROM colleges');
    console.log(`📊 Total colleges in database: ${result.rows[0].count}`);
    
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

async function importFromCSV(csvPath) {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });

  try {
    console.log(`📁 Importing from CSV: ${csvPath}`);
    
    const csvContent = fs.readFileSync(csvPath, 'utf8');
    const records = [];
    
    const parser = parse(csvContent, {
      columns: true,
      skip_empty_lines: true
    });
    
    for await (const record of parser) {
      // Map CSV columns to our schema
      // Adjust these column names based on actual NIRF CSV structure
      records.push({
        name: record.institute_name || record.name,
        program: record.program || 'B.Tech',
        city: record.city,
        state: record.state,
        nirf_rank: parseInt(record.rank) || null,
        nirf_year: parseInt(record.year) || 2024,
        fees_range: record.fees || 'Not specified',
        official_url: record.website || record.url || ''
      });
    }
    
    // Bulk insert
    for (const college of records) {
      await pool.query(
        `INSERT INTO colleges (name, program, city, state, nirf_rank, nirf_year, fees_range, official_url) 
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT DO NOTHING`,
        [
          college.name,
          college.program,
          college.city,
          college.state,
          college.nirf_rank,
          college.nirf_year,
          college.fees_range,
          college.official_url
        ]
      );
    }
    
    console.log(`✅ Successfully imported ${records.length} records from CSV`);
    
  } catch (error) {
    console.error('❌ CSV import failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  const csvPath = process.argv[2];
  if (csvPath && fs.existsSync(csvPath)) {
    importFromCSV(csvPath);
  } else {
    seed();
  }
}

module.exports = { seed, importFromCSV };
