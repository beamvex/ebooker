import { EbookGenerator } from './ebookGenerator';
import { promptUser } from './utils/prompt';

async function main() {
  try {
    console.log('Welcome to EBooker - AI-powered ebook generator');
    
    // Check for --mock flag
    const useMock = process.argv.includes('--mock');
    
    const topic = await promptUser('Enter the topic for your ebook: ');
    const title = await promptUser('Enter a title for your ebook (or press enter to generate one): ');
    const chapterCount = parseInt(await promptUser('How many chapters would you like? (default: 5): ') || '5');
    const outputFormat = await promptUser('Choose output format (markdown/pdf) [default: pdf]: ') || 'pdf';
    
    console.log(`\nGenerating your ebook on "${topic}"...`);
    
    const generator = new EbookGenerator();
    await generator.initialize(useMock);
    
    const ebook = await generator.generateEbook({
      topic,
      title: title || undefined,
      chapterCount,
      outputFormat: outputFormat as 'markdown' | 'pdf'
    });
    
    console.log(`\nSuccess! Your ebook has been saved to: ${ebook.outputPath}`);
  } catch (error) {
    console.error('Error generating ebook:', error);
  }
}

main();
