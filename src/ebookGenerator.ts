import { OpenAI } from 'openai';
import { MockOpenAI } from './mockOpenAI';
import * as fs from 'fs-extra';
import * as path from 'path';
import MarkdownIt from 'markdown-it';
import PDFDocument from 'pdfkit';
import dotenv from 'dotenv';
import { EbookOptions, EbookResult, Chapter } from './types';
import { KDPPreparer } from './kdp/kdpPreparer';

// Load environment variables
dotenv.config();

// Types moved to src/types.ts

export class EbookGenerator {
  private openai!: OpenAI;
  private md: MarkdownIt;
  
  constructor() {
    this.md = new MarkdownIt();
  }
  
  async initialize(useMock = false) {
    if (useMock) {
      console.log('Using mock OpenAI implementation for testing');
      this.openai = new MockOpenAI() as unknown as OpenAI;
      return;
    }
    
    const apiKey = process.env.OPENAI_API_KEY;
    
    if (!apiKey) {
      throw new Error('OpenAI API key not found. Please add it to your .env file. Use --mock flag to test with mock data.');
    }
    
    this.openai = new OpenAI({
      apiKey: apiKey
    });
  }
  
  async generateEbook(options: EbookOptions): Promise<EbookResult> {
    // Generate title if not provided
    const title = options.title || await this.generateTitle(options.topic);
    
    // Generate table of contents
    const chapterTitles = await this.generateTableOfContents(options.topic, options.chapterCount);
    
    // Generate content for each chapter
    const chapters: Chapter[] = [];
    for (let i = 0; i < chapterTitles.length; i++) {
      console.log(`Generating chapter ${i + 1}/${chapterTitles.length}: ${chapterTitles[i]}`);
      const content = await this.generateChapterContent(options.topic, title, chapterTitles[i], i + 1);
      chapters.push({
        title: chapterTitles[i],
        content
      });
    }
    
    // Create output directory if it doesn't exist
    const outputDir = path.join(process.cwd(), 'output');
    await fs.ensureDir(outputDir);
    
    // Save the ebook
    const sanitizedTitle = title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    let outputPath: string;
    let kdpPaths;
    
    if (options.outputFormat === 'markdown') {
      outputPath = await this.saveAsMarkdown(outputDir, sanitizedTitle, title, chapters);
    } else if (options.outputFormat === 'kdp') {
      // Prepare KDP files
      const kdpPreparer = new KDPPreparer();
      kdpPaths = await kdpPreparer.prepareForKDP(title, chapters, outputDir);
      outputPath = kdpPaths.htmlPath;
      
      console.log('\nPreparing KDP publishing files...');
      console.log(`- Creating HTML manuscript: ${path.basename(kdpPaths.htmlPath)}`);
      console.log(`- Creating cover template: ${path.basename(kdpPaths.coverPath)}`);
      console.log(`- Creating publishing guide: ${path.basename(kdpPaths.metadataPath)}`);
      
      // Also save as PDF for reference
      await this.saveAsPdf(outputDir, sanitizedTitle, title, chapters);
    } else {
      // Default to PDF
      outputPath = await this.saveAsPdf(outputDir, sanitizedTitle, title, chapters);
    }
    
    return {
      title,
      chapters,
      outputPath,
      kdpPaths
    };
  }
  
  private async generateTitle(topic: string): Promise<string> {
    const response = await this.openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that creates catchy and professional book titles.'
        },
        {
          role: 'user',
          content: `Create a catchy and professional title for an ebook about ${topic}. Respond with just the title, nothing else.`
        }
      ],
      temperature: 0.7,
      max_tokens: 50
    });
    
    return response.choices[0].message.content?.trim() || `The Complete Guide to ${topic}`;
  }
  
  private async generateTableOfContents(topic: string, chapterCount: number): Promise<string[]> {
    const response = await this.openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that creates well-structured book outlines.'
        },
        {
          role: 'user',
          content: `Create a table of contents for an ebook about ${topic} with exactly ${chapterCount} chapters. Respond with just the chapter titles separated by newlines, nothing else.`
        }
      ],
      temperature: 0.7,
      max_tokens: 200
    });
    
    const content = response.choices[0].message.content?.trim() || '';
    return content.split('\n').filter(line => line.trim() !== '');
  }
  
  private async generateChapterContent(topic: string, bookTitle: string, chapterTitle: string, chapterNumber: number): Promise<string> {
    const response = await this.openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant that writes comprehensive, engaging, and informative book chapters.'
        },
        {
          role: 'user',
          content: `Write chapter ${chapterNumber} titled "${chapterTitle}" for an ebook called "${bookTitle}" about ${topic}. 
          The chapter should be comprehensive (at least 1000 words), well-structured with subheadings, and provide valuable insights.
          Format the content in markdown.`
        }
      ],
      temperature: 0.7,
      max_tokens: 4000
    });
    
    return response.choices[0].message.content?.trim() || '';
  }
  
  private async saveAsMarkdown(outputDir: string, sanitizedTitle: string, title: string, chapters: Chapter[]): Promise<string> {
    const outputPath = path.join(outputDir, `${sanitizedTitle}.md`);
    
    let content = `# ${title}\n\n`;
    content += '## Table of Contents\n\n';
    
    chapters.forEach((chapter, index) => {
      content += `${index + 1}. [${chapter.title}](#chapter-${index + 1})\n`;
    });
    
    content += '\n';
    
    chapters.forEach((chapter, index) => {
      content += `<a name="chapter-${index + 1}"></a>\n`;
      content += `## Chapter ${index + 1}: ${chapter.title}\n\n`;
      content += `${chapter.content}\n\n`;
    });
    
    await fs.writeFile(outputPath, content);
    return outputPath;
  }
  
  private async saveAsPdf(outputDir: string, sanitizedTitle: string, title: string, chapters: Chapter[]): Promise<string> {
    const outputPath = path.join(outputDir, `${sanitizedTitle}.pdf`);
    
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(outputPath);
      
      doc.pipe(stream);
      
      // Title page
      doc.fontSize(24).text(title, { align: 'center' });
      doc.moveDown(2);
      doc.fontSize(12).text(`Generated on ${new Date().toLocaleDateString()}`, { align: 'center' });
      doc.addPage();
      
      // Table of Contents
      doc.fontSize(16).text('Table of Contents', { align: 'center' });
      doc.moveDown();
      
      chapters.forEach((chapter, index) => {
        doc.fontSize(12).text(`Chapter ${index + 1}: ${chapter.title}`);
        doc.moveDown(0.5);
      });
      
      // Chapters
      chapters.forEach((chapter, index) => {
        doc.addPage();
        doc.fontSize(16).text(`Chapter ${index + 1}: ${chapter.title}`, { align: 'center' });
        doc.moveDown();
        
        // Convert markdown to text (simple approach)
        const text = chapter.content
          .replace(/#{1,6}\s+(.+)/g, '$1')  // Remove headings
          .replace(/\*\*(.+)\*\*/g, '$1')   // Remove bold
          .replace(/\*(.+)\*/g, '$1')       // Remove italic
          .replace(/\[(.+)\]\(.+\)/g, '$1') // Remove links
          .trim();
        
        doc.fontSize(12).text(text, {
          align: 'justify',
          lineGap: 5
        });
      });
      
      doc.end();
      
      stream.on('finish', () => {
        resolve(outputPath);
      });
      
      stream.on('error', (err) => {
        reject(err);
      });
    });
  }
}
