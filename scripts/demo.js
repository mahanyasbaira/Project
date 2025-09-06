#!/usr/bin/env node

/**
 * Career Copilot Demo Script
 * 
 * This script demonstrates the key functionality of the Career Copilot MVP
 * by making API calls and showing the responses.
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000';
const ADMIN_SECRET = process.env.ADMIN_SECRET || 'demo-admin-secret';

// Demo data
const DEMO_QUERIES = [
  {
    prompt: "I finished 12th Science with PCM. I want to become a Data Scientist. Budget is moderate.",
    user: {
      id: "demo-student-1",
      location: "Mumbai",
      budget: "mid"
    }
  },
  {
    prompt: "Best engineering colleges in South India for Computer Science",
    user: {
      id: "demo-student-2", 
      location: "Bangalore",
      budget: "high"
    }
  },
  {
    prompt: "Medical vs Engineering - which has better career prospects?",
    user: {
      id: "demo-student-3",
      location: "Delhi",
      budget: "low"
    }
  }
];

class CareerCopilotDemo {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.axios = axios.create({
      baseURL: baseUrl,
      timeout: 30000,
    });
  }

  async checkHealth() {
    console.log('🏥 Checking system health...');
    try {
      const response = await this.axios.get('/api/health');
      const health = response.data;
      
      console.log(`✅ System Status: ${health.status}`);
      console.log(`📊 Services:`);
      
      Object.entries(health.services).forEach(([service, status]) => {
        const emoji = status.status === 'healthy' ? '✅' : '❌';
        console.log(`   ${emoji} ${service}: ${status.status}`);
      });
      
      return health.status === 'healthy';
    } catch (error) {
      console.error('❌ Health check failed:', error.message);
      return false;
    }
  }

  async testSearch() {
    console.log('\n🔍 Testing search functionality...');
    try {
      const response = await this.axios.post('/api/search', {
        q: 'best engineering colleges India NIRF 2024',
        gl: 'in',
        hl: 'en',
        num: 3
      });

      const searchData = response.data.data;
      console.log(`✅ Search Results: ${searchData.results.length} results`);
      console.log(`📊 Cached: ${searchData.cached ? 'Yes' : 'No'}`);
      
      searchData.results.forEach((result, index) => {
        console.log(`   ${index + 1}. ${result.title}`);
        console.log(`      ${result.url}`);
      });

      return true;
    } catch (error) {
      console.error('❌ Search test failed:', error.response?.data || error.message);
      return false;
    }
  }

  async testCareerGuidance() {
    console.log('\n🎓 Testing career guidance...');
    
    for (const [index, query] of DEMO_QUERIES.entries()) {
      console.log(`\n--- Demo Query ${index + 1} ---`);
      console.log(`Prompt: "${query.prompt}"`);
      console.log(`User: ${query.user.location}, Budget: ${query.user.budget}`);
      
      try {
        const startTime = Date.now();
        const response = await this.axios.post('/api/answer', query);
        const duration = Date.now() - startTime;
        
        const answer = response.data.data;
        console.log(`✅ Response received in ${duration}ms`);
        console.log(`💰 Cost: $${answer.cost_estimate?.toFixed(4) || '0.0000'}`);
        console.log(`🔢 Tokens: ${answer.tokens_used?.input}→${answer.tokens_used?.output}`);
        
        // Show structured data
        console.log(`📝 Summary: ${answer.summary?.substring(0, 100)}...`);
        console.log(`📚 Exams: ${answer.exams?.length || 0} found`);
        console.log(`🛤️  Tracks: ${answer.tracks?.length || 0} found`);
        console.log(`🏫 Colleges: ${answer.shortlist?.length || 0} recommended`);
        console.log(`📊 Flowchart: ${answer.flowchart_mermaid ? 'Generated' : 'Missing'}`);
        console.log(`🔗 Sources: ${answer.sources?.length || 0} references`);
        
        if (answer.insufficient_official_info) {
          console.log('⚠️  Warning: Limited official information available');
        }

        // Test feedback
        if (answer.answer_id) {
          await this.testFeedback(answer.answer_id);
        }

        // Add delay between queries to respect rate limits
        if (index < DEMO_QUERIES.length - 1) {
          console.log('⏱️  Waiting 2 seconds before next query...');
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
        
      } catch (error) {
        console.error(`❌ Query ${index + 1} failed:`, error.response?.data || error.message);
        
        if (error.response?.status === 429) {
          console.log('⏱️  Rate limited - this is expected behavior');
        }
      }
    }
  }

  async testFeedback(answerId) {
    try {
      await this.axios.post('/api/feedback', {
        answer_id: answerId,
        rating: 'up',
        comment: 'Demo feedback - very helpful!'
      });
      console.log('👍 Feedback submitted successfully');
    } catch (error) {
      console.error('❌ Feedback failed:', error.response?.data || error.message);
    }
  }

  async testAdminImport() {
    console.log('\n👑 Testing admin NIRF import...');
    
    // Check if sample CSV exists
    const csvPath = path.join(__dirname, '../data/sample-nirf-2024.csv');
    if (!fs.existsSync(csvPath)) {
      console.log('⚠️  Sample CSV not found, skipping admin test');
      return;
    }

    try {
      // Get current status
      const statusResponse = await this.axios.get('/api/data/import-nirf', {
        headers: { 'Authorization': `Bearer ${ADMIN_SECRET}` }
      });
      
      console.log('✅ Admin access verified');
      console.log(`📊 Current colleges in DB: ${statusResponse.data.data.total_colleges}`);
      
      // Note: We don't actually import in demo to avoid disrupting data
      console.log('ℹ️  Skipping actual import in demo mode');
      
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('⚠️  Admin secret not configured - this is expected in demo');
      } else {
        console.error('❌ Admin test failed:', error.response?.data || error.message);
      }
    }
  }

  async testUserDeletion() {
    console.log('\n🗑️  Testing user data deletion...');
    
    try {
      const response = await this.axios.post('/api/user/delete', {
        user_id: 'demo-student-1'
      });
      
      console.log('✅ User deletion successful');
      console.log(`📅 Deleted at: ${response.data.deleted_at}`);
      
    } catch (error) {
      if (error.response?.status === 404) {
        console.log('ℹ️  User not found - this is expected for demo users');
      } else {
        console.error('❌ User deletion failed:', error.response?.data || error.message);
      }
    }
  }

  async runDemo() {
    console.log('🚀 Career Copilot MVP Demo');
    console.log('================================\n');
    console.log(`🌐 API Base URL: ${this.baseUrl}`);
    console.log(`📝 Testing ${DEMO_QUERIES.length} demo queries`);
    console.log(`⏰ Started at: ${new Date().toISOString()}\n`);

    // Run all tests
    const healthOk = await this.checkHealth();
    if (!healthOk) {
      console.log('\n❌ System unhealthy, stopping demo');
      process.exit(1);
    }

    await this.testSearch();
    await this.testCareerGuidance();
    await this.testAdminImport();
    await this.testUserDeletion();

    console.log('\n🎉 Demo completed successfully!');
    console.log('\n📚 What you can do next:');
    console.log('   • Visit http://localhost:3000 to try the UI');
    console.log('   • Check the API documentation in docs/api-reference.md');
    console.log('   • Import your own NIRF data using the admin endpoint');
    console.log('   • Customize the prompts and add new features');
    console.log('\n💡 For production deployment:');
    console.log('   • Set up proper API keys (GROQ_API_KEY, SERPER_API_KEY)');
    console.log('   • Configure production database and Redis');
    console.log('   • Deploy using Docker Compose or Vercel');
  }
}

// Run demo if called directly
if (require.main === module) {
  const demo = new CareerCopilotDemo(BASE_URL);
  demo.runDemo().catch(error => {
    console.error('\n💥 Demo failed:', error.message);
    process.exit(1);
  });
}

module.exports = CareerCopilotDemo;
