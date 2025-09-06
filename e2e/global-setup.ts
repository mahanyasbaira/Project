import { chromium, FullConfig } from '@playwright/test';

async function globalSetup(config: FullConfig) {
  console.log('🔧 Setting up E2E tests...');
  
  // Set up test environment variables
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_career_copilot';
  process.env.REDIS_URL = 'redis://localhost:6379/1';
  
  // Mock API keys for testing
  process.env.GROQ_API_KEY = 'test_groq_key';
  process.env.SERPER_API_KEY = 'test_serper_key';
  process.env.ADMIN_SECRET = 'test_admin_secret';
  
  // Launch a browser to warm up
  const browser = await chromium.launch();
  
  // Create a context and page to test basic connectivity
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    // Wait for the dev server to be ready
    console.log('⏳ Waiting for dev server...');
    await page.goto('http://localhost:3000', { 
      waitUntil: 'networkidle',
      timeout: 60000 
    });
    console.log('✅ Dev server is ready');
  } catch (error) {
    console.error('❌ Failed to connect to dev server:', error);
    throw error;
  } finally {
    await context.close();
    await browser.close();
  }
  
  console.log('✅ E2E setup complete');
}

export default globalSetup;
