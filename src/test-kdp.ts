import { EbookGenerator } from './ebookGenerator';
import { KDPPaths } from './types';
import * as path from 'path';
import * as fs from 'fs-extra';

/**
 * Simple test script to verify KDP functionality
 */
async function testKDP() {
  console.log('Testing KDP functionality...');
  
  // Create a generator
  const useMock = process.argv.includes('--mock');
  const generator = new EbookGenerator();
  await generator.initialize(useMock);
  
  // Sample ebook data
  const topic = 'JavaScript Programming';
  const title = 'The Complete Guide to JavaScript Programming';
  const chapterCount = 3;
  
  try {
    console.log(`Generating test ebook on "${topic}" with KDP format...`);
    
    const ebook = await generator.generateEbook({
      topic,
      title,
      chapterCount,
      outputFormat: 'kdp'
    });
    
    console.log('\nEbook generation successful!');
    console.log(`Title: ${ebook.title}`);
    console.log(`Chapters: ${ebook.chapters.length}`);
    console.log(`Output path: ${ebook.outputPath}`);
    
    if (ebook.kdpPaths) {
      console.log('\nKDP files generated:');
      console.log(`- HTML Manuscript: ${ebook.kdpPaths.htmlPath}`);
      console.log(`- Cover Template: ${ebook.kdpPaths.coverPath}`);
      console.log(`- Publishing Guide: ${ebook.kdpPaths.metadataPath}`);
      
      // Verify files exist
      const files = [
        ebook.kdpPaths.htmlPath,
        ebook.kdpPaths.coverPath,
        ebook.kdpPaths.metadataPath
      ];
      
      for (const file of files) {
        const exists = await fs.pathExists(file);
        console.log(`${path.basename(file)} exists: ${exists}`);
      }
    } else {
      console.error('Error: KDP paths not generated!');
    }
  } catch (error) {
    console.error('Error testing KDP functionality:', error);
  }
}

// Run the test
testKDP().catch(console.error);
