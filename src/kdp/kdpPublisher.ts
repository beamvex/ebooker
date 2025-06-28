import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { KDPPaths } from '../types';
import * as fs from 'fs-extra';
import * as path from 'path';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Add stealth plugin to avoid detection
puppeteer.use(StealthPlugin());

interface KDPPublishOptions {
  title: string;
  subtitle?: string;
  description: string;
  keywords: string[];
  category: string;
  coverImagePath: string;
  kdpPaths: KDPPaths;
  email: string;
  password: string;
}

export class KDPPublisher {
  private browser: any;
  private page: any;
  
  async initialize() {
    console.log('Initializing KDP Publisher...');
    this.browser = await puppeteer.launch({
      headless: false, // Set to true for production
      defaultViewport: null,
      args: ['--start-maximized', '--no-sandbox', '--disable-setuid-sandbox']
    });
    this.page = await this.browser.newPage();
    
    // Set a reasonable timeout
    await this.page.setDefaultNavigationTimeout(60000);
    
    console.log('Browser initialized');
  }
  
  async login(email: string, password: string) {
    console.log('Logging in to KDP...');
    
    try {
      // Navigate to KDP login page
      console.log('Navigating to KDP login page...');
      await this.page.goto('https://kdp.amazon.com/en_US/', { waitUntil: 'networkidle2', timeout: 60000 });
      
      // Check if we're already on a login page
      console.log('Checking for login form...');
      
      // Take a screenshot to debug
      await this.page.screenshot({ path: 'kdp-login-page.png' });
      console.log('Saved screenshot of the current page to kdp-login-page.png');
      
      // Look for sign-in button if we're on the homepage
      const signInButton = await this.page.$('a[href*="signin"]');
      if (signInButton) {
        console.log('Found sign-in button, clicking it...');
        await signInButton.click();
        await this.page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 60000 });
      }
      
      // Now we should be on the login page
      console.log('Looking for email input field...');
      
      // Wait for email input with increased timeout
      await this.page.waitForSelector('#ap_email, input[name="email"]', { timeout: 60000 });
      
      // Type email
      console.log('Entering email address...');
      await this.page.type('#ap_email, input[name="email"]', email);
      
      // Look for continue button
      const continueButton = await this.page.$('#continue, input[id*="continue"], button[id*="continue"]');
      if (continueButton) {
        console.log('Clicking continue button...');
        await continueButton.click();
        await this.page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
      }
      
      // Wait for password input
      console.log('Looking for password input field...');
      await this.page.waitForSelector('#ap_password, input[name="password"]', { timeout: 60000 });
      
      // Type password
      console.log('Entering password...');
      await this.page.type('#ap_password, input[name="password"]', password);
      
      // Click sign-in button
      console.log('Clicking sign-in button...');
      await this.page.click('#signInSubmit, input[id*="signIn"], button[id*="signIn"]');
      
      // Wait for login to complete
      console.log('Waiting for login to complete...');
      await this.page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
      
      // Check if we're logged in by looking for common elements on the KDP dashboard
      const isLoggedIn = await this.page.$('a[href*="bookshelf"], .kdp-header, .bookshelf');
      
      if (isLoggedIn) {
        console.log('Login successful');
      } else {
        // Take another screenshot to debug
        await this.page.screenshot({ path: 'kdp-after-login.png' });
        console.log('Saved screenshot after login attempt to kdp-after-login.png');
        
        console.log('Login status unclear. Please check the browser window to see if manual intervention is needed.');
      }
    } catch (error) {
      console.error('Login process encountered an error:', error);
      
      // Take a screenshot to help debug
      try {
        await this.page.screenshot({ path: 'kdp-login-error.png' });
        console.log('Saved error screenshot to kdp-login-error.png');
      } catch (screenshotError) {
        console.error('Could not save error screenshot:', screenshotError);
      }
      
      throw new Error(`KDP login failed: ${error instanceof Error ? error.message : String(error)}`);
    }
    
    // Check if we need to solve a CAPTCHA or handle 2FA
    if (await this.page.$('#auth-captcha-image') !== null) {
      console.log('CAPTCHA detected. Please solve the CAPTCHA manually.');
      // Wait for manual CAPTCHA solving
      await this.page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 300000 });
    }
    
    // Check for 2FA
    if (await this.page.$('#auth-mfa-otpcode') !== null) {
      console.log('2FA detected. Please enter the code manually.');
      // Wait for manual 2FA entry
      await this.page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 300000 });
    }
  }
  
  async createNewBook() {
    console.log('Creating new Kindle eBook...');
    
    // Navigate to KDP dashboard
    await this.page.goto('https://kdp.amazon.com/en_US/bookshelf', { waitUntil: 'networkidle2' });
    
    // Click on "Create a New Book" button
    await this.page.waitForSelector('a[href*="title-setup"]');
    await this.page.click('a[href*="title-setup"]');
    
    // Select Kindle eBook
    await this.page.waitForSelector('a[href*="kindle-ebook"]');
    await this.page.click('a[href*="kindle-ebook"]');
    
    // Wait for the page to load
    await this.page.waitForNavigation({ waitUntil: 'networkidle2' });
    console.log('New Kindle eBook creation started');
  }
  
  async fillBookDetails(options: KDPPublishOptions) {
    console.log('Filling book details...');
    
    // Language selection (English)
    await this.page.waitForSelector('#data-print-book-language');
    await this.page.select('#data-print-book-language', 'en');
    
    // Book title
    await this.page.waitForSelector('#data-print-book-title');
    await this.page.type('#data-print-book-title', options.title);
    
    // Subtitle (if provided)
    if (options.subtitle) {
      await this.page.waitForSelector('#data-print-book-subtitle');
      await this.page.type('#data-print-book-subtitle', options.subtitle);
    }
    
    // Series (skip)
    
    // Edition (skip)
    
    // Author (use the name from the account)
    
    // Description
    await this.page.waitForSelector('#data-print-book-description');
    await this.page.type('#data-print-book-description', options.description);
    
    // Publishing rights (select "I own the copyright")
    await this.page.waitForSelector('#non-public-domain');
    await this.page.click('#non-public-domain');
    
    // Keywords
    for (let i = 0; i < Math.min(options.keywords.length, 7); i++) {
      const keywordSelector = `#data-print-book-keywords-${i}`;
      await this.page.waitForSelector(keywordSelector);
      await this.page.type(keywordSelector, options.keywords[i]);
    }
    
    // Categories
    await this.page.waitForSelector('#data-print-book-categories-button-proto');
    await this.page.click('#data-print-book-categories-button-proto');
    
    // Wait for categories modal to open
    await this.page.waitForSelector('.categoryPicker');
    
    // This part is complex and may require specific handling based on the category structure
    // For now, we'll just close the modal and assume the user will select categories manually
    await this.page.waitForSelector('.a-button-close');
    await this.page.click('.a-button-close');
    
    // Age range (skip)
    
    // Save and continue
    await this.page.waitForSelector('#save-and-continue-announce');
    await this.page.click('#save-and-continue-announce');
    
    // Wait for navigation to the next page
    await this.page.waitForNavigation({ waitUntil: 'networkidle2' });
    console.log('Book details filled');
  }
  
  async uploadManuscript(htmlPath: string) {
    console.log('Uploading manuscript...');
    
    // Wait for the upload button
    await this.page.waitForSelector('#data-print-book-publisher-interior-file-upload-browse');
    
    // Set up file input handler
    const fileInput = await this.page.$('input[type=file]');
    await fileInput.uploadFile(htmlPath);
    
    // Wait for upload to complete
    await this.page.waitForSelector('.interior-success', { timeout: 120000 });
    console.log('Manuscript uploaded successfully');
    
    // Wait for processing to complete
    await this.page.waitForSelector('.a-alert-success', { timeout: 300000 });
    console.log('Manuscript processed successfully');
  }
  
  async uploadCover(coverImagePath: string) {
    console.log('Uploading cover image...');
    
    // Navigate to cover upload section
    await this.page.waitForSelector('a[href*="cover-section"]');
    await this.page.click('a[href*="cover-section"]');
    
    // Wait for the page to load
    await this.page.waitForNavigation({ waitUntil: 'networkidle2' });
    
    // Select "Upload a cover you already have" option
    await this.page.waitForSelector('#data-print-book-publisher-cover-choice-browse');
    await this.page.click('#data-print-book-publisher-cover-choice-browse');
    
    // Set up file input handler
    const fileInput = await this.page.$('input[type=file]');
    await fileInput.uploadFile(coverImagePath);
    
    // Wait for upload to complete
    await this.page.waitForSelector('.cover-success', { timeout: 120000 });
    console.log('Cover uploaded successfully');
    
    // Wait for processing to complete
    await this.page.waitForSelector('.a-alert-success', { timeout: 300000 });
    console.log('Cover processed successfully');
  }
  
  async previewBook() {
    console.log('Previewing book...');
    
    // Click on Launch Previewer button
    await this.page.waitForSelector('#data-print-book-publisher-preview-book-button-announce');
    await this.page.click('#data-print-book-publisher-preview-book-button-announce');
    
    // Wait for the previewer to load
    await this.page.waitForSelector('.kindle-previewer-container', { timeout: 120000 });
    console.log('Book preview loaded');
    
    // Allow time to review the preview
    console.log('Please review the book preview. The automation will continue in 60 seconds...');
    await new Promise(resolve => setTimeout(resolve, 60000));
    
    // Close the previewer
    await this.page.waitForSelector('.a-button-close');
    await this.page.click('.a-button-close');
    
    // Save and continue
    await this.page.waitForSelector('#save-and-continue-announce');
    await this.page.click('#save-and-continue-announce');
    
    // Wait for navigation to the next page
    await this.page.waitForNavigation({ waitUntil: 'networkidle2' });
    console.log('Preview completed');
  }
  
  async setPricing() {
    console.log('Setting pricing...');
    
    // Select KDP Select enrollment (70% royalty option)
    await this.page.waitForSelector('#data-print-book-publisher-kdp-select-checkbox');
    await this.page.click('#data-print-book-publisher-kdp-select-checkbox');
    
    // Set territories (all territories)
    await this.page.waitForSelector('#data-print-book-publisher-territories-choice-worldwide');
    await this.page.click('#data-print-book-publisher-territories-choice-worldwide');
    
    // Set price (e.g., $2.99 for 70% royalty)
    await this.page.waitForSelector('#data-print-book-publisher-us-price');
    await this.page.type('#data-print-book-publisher-us-price', '2.99');
    
    // Save and publish
    await this.page.waitForSelector('#save-and-publish-announce');
    await this.page.click('#save-and-publish-announce');
    
    // Confirm publish
    await this.page.waitForSelector('#confirm-publish-announce');
    await this.page.click('#confirm-publish-announce');
    
    // Wait for confirmation
    await this.page.waitForSelector('.a-alert-success', { timeout: 60000 });
    console.log('Book published successfully!');
  }
  
  async close() {
    if (this.browser) {
      await this.browser.close();
      console.log('Browser closed');
    }
  }
  
  async publishBook(options: KDPPublishOptions) {
    try {
      await this.initialize();
      await this.login(options.email, options.password);
      await this.createNewBook();
      await this.fillBookDetails(options);
      await this.uploadManuscript(options.kdpPaths.htmlPath);
      await this.uploadCover(options.coverImagePath);
      await this.previewBook();
      await this.setPricing();
      console.log('Book publishing process completed successfully!');
    } catch (error) {
      console.error('Error during publishing process:', error);
    } finally {
      // Don't close the browser automatically to allow for manual intervention if needed
      // await this.close();
    }
  }
}
