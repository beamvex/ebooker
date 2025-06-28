import { KDPPublisher } from './kdp/kdpPublisher';
import * as fs from 'fs-extra';
import * as path from 'path';
import { promptUser } from './utils/prompt';
import dotenv from 'dotenv';
import { KDPPaths } from './types';

// Load environment variables
dotenv.config();

async function main() {
  try {
    console.log('EBooker - KDP Publishing Tool');
    console.log('============================\n');
    
    // Check if KDP credentials are in .env
    const kdpEmail = process.env.KDP_EMAIL;
    const kdpPassword = process.env.KDP_PASSWORD;
    
    let email = kdpEmail;
    let password = kdpPassword;
    
    if (!email) {
      email = await promptUser('Enter your KDP/Amazon email: ');
    }
    
    if (!password) {
      password = await promptUser('Enter your KDP/Amazon password: ');
      console.log('Note: For security, consider adding KDP_EMAIL and KDP_PASSWORD to your .env file instead.');
    }
    
    if (!email || !password) {
      throw new Error('KDP email and password are required');
    }
    
    // Get the path to the KDP files
    let kdpHtmlPath = process.argv.find(arg => arg.startsWith('--html='))?.split('=')[1];
    
    if (!kdpHtmlPath) {
      kdpHtmlPath = await promptUser('Enter the path to your KDP HTML manuscript file: ');
    }
    
    if (!fs.existsSync(kdpHtmlPath)) {
      throw new Error(`HTML manuscript file not found: ${kdpHtmlPath}`);
    }
    
    // Derive other KDP paths based on the HTML path
    const baseName = path.basename(kdpHtmlPath, '.html');
    const dirName = path.dirname(kdpHtmlPath);
    
    const kdpCoverHtmlPath = path.join(dirName, `${baseName}_cover.html`);
    const kdpMetadataPath = path.join(dirName, `${baseName}_metadata.txt`);
    
    if (!fs.existsSync(kdpCoverHtmlPath)) {
      throw new Error(`Cover HTML file not found: ${kdpCoverHtmlPath}`);
    }
    
    if (!fs.existsSync(kdpMetadataPath)) {
      throw new Error(`Metadata file not found: ${kdpMetadataPath}`);
    }
    
    // Get or create a cover image
    let coverImagePath = process.argv.find(arg => arg.startsWith('--cover='))?.split('=')[1];
    
    if (!coverImagePath) {
      console.log('\nIMPORTANT: KDP requires a cover image in JPG or TIFF format.');
      console.log('You need to convert the HTML cover template to an image.');
      console.log('1. Open the HTML cover file in a browser');
      console.log('2. Take a screenshot or use a browser extension to capture it');
      console.log('3. Save it as a JPG or TIFF file with dimensions of at least 1600x2560 pixels\n');
      
      coverImagePath = await promptUser('Enter the path to your cover image file (JPG/TIFF): ');
    }
    
    if (!fs.existsSync(coverImagePath)) {
      throw new Error(`Cover image file not found: ${coverImagePath}`);
    }
    
    // Get book details
    const title = await promptUser('Enter book title: ');
    const subtitle = await promptUser('Enter subtitle (optional): ');
    const description = await promptUser('Enter book description: ');
    
    console.log('\nEnter up to 7 keywords for your book (helps with discoverability)');
    const keywords: string[] = [];
    for (let i = 0; i < 7; i++) {
      const keyword = await promptUser(`Keyword ${i + 1} (press Enter to skip): `);
      if (keyword) {
        keywords.push(keyword);
      } else {
        break;
      }
    }
    
    const category = await promptUser('Enter primary book category: ');
    
    // Confirm details before proceeding
    console.log('\nReview your book details:');
    console.log(`Title: ${title}`);
    if (subtitle) console.log(`Subtitle: ${subtitle}`);
    console.log(`Description: ${description}`);
    console.log(`Keywords: ${keywords.join(', ')}`);
    console.log(`Category: ${category}`);
    console.log(`HTML Manuscript: ${kdpHtmlPath}`);
    console.log(`Cover Image: ${coverImagePath}`);
    
    const confirm = await promptUser('\nProceed with publishing? (y/n): ');
    
    if (confirm.toLowerCase() !== 'y') {
      console.log('Publishing cancelled');
      return;
    }
    
    // Create KDP paths object
    const kdpPaths: KDPPaths = {
      htmlPath: kdpHtmlPath,
      coverPath: kdpCoverHtmlPath,
      metadataPath: kdpMetadataPath,
      kdpDir: dirName
    };
    
    // Start the publishing process
    const publisher = new KDPPublisher();
    await publisher.publishBook({
      title,
      subtitle,
      description,
      keywords,
      category,
      coverImagePath,
      kdpPaths,
      email,
      password
    });
    
    console.log('\nPublishing process completed!');
    console.log('Note: It may take up to 72 hours for your book to appear on Amazon.');
    
  } catch (error) {
    console.error('Error:', error);
  }
}

main();
