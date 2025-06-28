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
      args: ['--start-maximized']
    });
    this.page = await this.browser.newPage();
    
    // Set a reasonable timeout
    await this.page.setDefaultNavigationTimeout(60000);
    
    console.log('Browser initialized');
  }
  
  async login(email: string, password: string) {
    console.log('Logging in to KDP...');
    
    // Navigate to KDP login page
    await this.page.goto('https://kdp.amazon.com/signin', { waitUntil: 'networkidle2' });
    
    // Enter email
    await this.page.waitForSelector('#ap_email');
    await this.page.type('#ap_email', email);
    await this.page.click('#continue');
    
    // Enter password
    await this.page.waitForSelector('#ap_password');
    await this.page.type('#ap_password', password);
    await this.page.click('#signInSubmit');
    
    // Wait for login to complete
    try {
      await this.page.waitForNavigation({ waitUntil: 'networkidle2' });
      console.log('Login successful');
    } catch (error) {
      console.error('Login failed:', error);
      throw new Error('Failed to login to KDP');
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
