import { EbookGenerator } from './ebookGenerator';
import { promptUser } from './utils/prompt';
import { EbookOptions } from './types';

async function main() {
  try {
    // Check command line arguments
    const useMock = process.argv.includes('--mock');
    const directKdp = process.argv.includes('--kdp');
    const directTopic = process.argv.find(arg => arg.startsWith('--topic='))?.split('=')[1];
    const directTitle = process.argv.find(arg => arg.startsWith('--title='))?.split('=')[1];
    const directChapterCount = process.argv.find(arg => arg.startsWith('--chapters='))?.split('=')[1];
    
    // Initialize the ebook generator
    const generator = new EbookGenerator();
    await generator.initialize(useMock);
    
    let topic: string;
    let title: string;
    let chapterCount: number;
    let outputFormat: 'markdown' | 'pdf' | 'kdp';
    
    // Check if we're using direct command line arguments
    if (directKdp && directTopic) {
      // Use command line arguments
      topic = directTopic;
      title = directTitle || '';
      chapterCount = directChapterCount ? parseInt(directChapterCount) : 5;
      outputFormat = 'kdp';
      
      console.log(`Generating KDP ebook on topic: "${topic}"${title ? ` with title: "${title}"` : ''} with ${chapterCount} chapters...`);
    } else {
      // Use interactive prompts
      console.log('Welcome to EBooker - AI-powered ebook generator');
      
      // Get user input
      topic = await promptUser('Enter the topic for your ebook: ');
      title = await promptUser('Enter a title for your ebook (or press enter to generate one): ');
      chapterCount = parseInt(await promptUser('How many chapters would you like? (default: 5): ') || '5');
      const formatInput = await promptUser('Choose output format (markdown/pdf/kdp) [default: pdf]: ') || 'pdf';
      outputFormat = formatInput as 'markdown' | 'pdf' | 'kdp';
      
      // Validate output format
      if (!['markdown', 'pdf', 'kdp'].includes(outputFormat)) {
        console.log(`Invalid output format: ${outputFormat}. Using default: pdf`);
        outputFormat = 'pdf';
      }
      
      console.log(`\nGenerating your ebook on "${topic}"...`);
    }
    
    const ebook = await generator.generateEbook({
      topic,
      title: title || undefined,
      chapterCount,
      outputFormat
    });
    
    console.log(`\nSuccess! Your ebook has been saved to: ${ebook.outputPath}`);
    
    // If KDP format was selected, provide additional information
    if (outputFormat === 'kdp' && ebook.kdpPaths) {
      console.log('\nKDP Publishing Files:');
      console.log(`- HTML Manuscript: ${ebook.kdpPaths.htmlPath}`);
      console.log(`- Cover Template: ${ebook.kdpPaths.coverPath}`);
      console.log(`- Publishing Guide: ${ebook.kdpPaths.metadataPath}`);
      console.log('\nTo publish your ebook on Amazon KDP:');
      console.log('1. Go to https://kdp.amazon.com and sign in');
      console.log('2. Click "Create a New Book" and select "Kindle eBook"');
      console.log('3. Fill in your book details and upload the HTML file as your manuscript');
      console.log('4. Use the cover template to create a cover image (see COVER_INSTRUCTIONS.md)');
      console.log('5. Set your pricing and publish');
    }
  } catch (error) {
    console.error('Error generating ebook:', error);
  }
}

main();
