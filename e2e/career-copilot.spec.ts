import { test, expect } from '@playwright/test';

test.describe('Career Copilot Application', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should load the homepage', async ({ page }) => {
    await expect(page).toHaveTitle(/Career Copilot/);
    await expect(page.locator('h2')).toContainText('Career Copilot');
  });

  test('should show empty state when no conversations exist', async ({ page }) => {
    await expect(page.locator('text=Welcome to Career Copilot')).toBeVisible();
    await expect(page.locator('text=Start Your Career Journey')).toBeVisible();
  });

  test('should create new conversation when start button is clicked', async ({ page }) => {
    await page.click('text=Start Your Career Journey');
    
    // Should show chat input
    await expect(page.locator('textarea[placeholder*="Ask about your career"]')).toBeVisible();
    
    // Should show quick suggestions
    await expect(page.locator('text=Quick suggestions:')).toBeVisible();
  });

  test('should handle quick suggestion clicks', async ({ page }) => {
    // Start a new conversation
    await page.click('text=Start Your Career Journey');
    
    // Click on a quick suggestion
    await page.click('text=I finished 12th Science, want to become a Data Scientist');
    
    // Should show user message in chat
    await expect(page.locator('text=I finished 12th Science, want to become a Data Scientist')).toBeVisible();
  });

  test('should allow typing and sending messages', async ({ page }) => {
    // Start a new conversation
    await page.click('text=Start Your Career Journey');
    
    const textarea = page.locator('textarea[placeholder*="Ask about your career"]');
    const sendButton = page.locator('button[type="submit"]');
    
    // Type a message
    await textarea.fill('I want to study engineering in Mumbai');
    
    // Send button should be enabled
    await expect(sendButton).not.toBeDisabled();
    
    // Send the message
    await sendButton.click();
    
    // Should show user message
    await expect(page.locator('text=I want to study engineering in Mumbai')).toBeVisible();
    
    // Textarea should be cleared
    await expect(textarea).toHaveValue('');
  });

  test('should handle Enter key to send message', async ({ page }) => {
    await page.click('text=Start Your Career Journey');
    
    const textarea = page.locator('textarea[placeholder*="Ask about your career"]');
    
    await textarea.fill('Test message with Enter key');
    await textarea.press('Enter');
    
    await expect(page.locator('text=Test message with Enter key')).toBeVisible();
  });

  test('should not send message on Shift+Enter', async ({ page }) => {
    await page.click('text=Start Your Career Journey');
    
    const textarea = page.locator('textarea[placeholder*="Ask about your career"]');
    
    await textarea.fill('Test message');
    await textarea.press('Shift+Enter');
    
    // Message should still be in textarea, not sent
    await expect(textarea).toHaveValue('Test message');
  });

  test('should show conversation in sidebar after creating', async ({ page }) => {
    await page.click('text=Start Your Career Journey');
    
    const textarea = page.locator('textarea[placeholder*="Ask about your career"]');
    await textarea.fill('Engineering colleges in Delhi');
    await textarea.press('Enter');
    
    // Should show conversation in sidebar
    await expect(page.locator('text=Engineering colleges guidance')).toBeVisible();
  });

  test('should handle mobile menu toggle', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Mobile menu should be hidden initially
    const sidebar = page.locator('[class*="sidebar"]');
    await expect(sidebar).toHaveClass(/translate-x-full/);
    
    // Click hamburger menu
    await page.click('button[aria-label="Menu"]');
    
    // Sidebar should be visible
    await expect(sidebar).toHaveClass(/translate-x-0/);
  });

  test('should be responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    
    await expect(page.locator('h1')).toContainText('Career Copilot');
    await expect(page.locator('text=Start Your Career Journey')).toBeVisible();
  });

  test('should handle empty message submission gracefully', async ({ page }) => {
    await page.click('text=Start Your Career Journey');
    
    const sendButton = page.locator('button[type="submit"]');
    
    // Send button should be disabled for empty message
    await expect(sendButton).toBeDisabled();
    
    // Try to click anyway
    await sendButton.click({ force: true });
    
    // No message should appear in chat
    await expect(page.locator('[class*="chat-message"]')).toHaveCount(0);
  });

  test('should show loading state when sending message', async ({ page }) => {
    await page.click('text=Start Your Career Journey');
    
    const textarea = page.locator('textarea[placeholder*="Ask about your career"]');
    await textarea.fill('Test loading state');
    await textarea.press('Enter');
    
    // Should show loading spinner briefly
    await expect(page.locator('[class*="animate-spin"]')).toBeVisible();
  });

  test('should persist conversations in localStorage', async ({ page }) => {
    await page.click('text=Start Your Career Journey');
    
    const textarea = page.locator('textarea[placeholder*="Ask about your career"]');
    await textarea.fill('Persistent conversation test');
    await textarea.press('Enter');
    
    // Reload page
    await page.reload();
    
    // Conversation should still be visible
    await expect(page.locator('text=Persistent conversation test')).toBeVisible();
  });

  test('should handle conversation deletion', async ({ page }) => {
    await page.click('text=Start Your Career Journey');
    
    const textarea = page.locator('textarea[placeholder*="Ask about your career"]');
    await textarea.fill('Conversation to delete');
    await textarea.press('Enter');
    
    // Wait for conversation to appear in sidebar
    await expect(page.locator('text=Conversation to delete guidance')).toBeVisible();
    
    // Click delete button (might need to hover first)
    const deleteButton = page.locator('button[title*="Delete"]').first();
    await deleteButton.hover();
    await deleteButton.click();
    
    // Click again to confirm
    await deleteButton.click();
    
    // Conversation should be removed
    await expect(page.locator('text=Conversation to delete guidance')).not.toBeVisible();
  });

  test('should handle new conversation creation', async ({ page }) => {
    // Create first conversation
    await page.click('text=Start Your Career Journey');
    
    const textarea = page.locator('textarea[placeholder*="Ask about your career"]');
    await textarea.fill('First conversation');
    await textarea.press('Enter');
    
    // Create new conversation
    await page.click('button[title="New conversation"]');
    
    // Should show empty chat input
    await expect(textarea).toHaveValue('');
    await expect(page.locator('text=Quick suggestions:')).toBeVisible();
  });
});

test.describe('API Health Check', () => {
  test('should have healthy API endpoints', async ({ page }) => {
    const response = await page.request.get('/api/health');
    expect(response.status()).toBe(200);
    
    const data = await response.json();
    expect(data.status).toBe('healthy');
  });
});
