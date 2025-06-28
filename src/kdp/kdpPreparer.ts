import * as fs from 'fs-extra';
import * as path from 'path';
import { Chapter, KDPPaths } from '../types';
import { CoverGenerator } from './coverGenerator';

/**
 * KDPPreparer handles the preparation of ebook files for Kindle Direct Publishing
 */
export class KDPPreparer {
  /**
   * Prepares a KDP-ready file from the generated ebook content
   * 
   * @param title The title of the ebook
   * @param chapters The chapters of the ebook
   * @param outputDir The directory to save the KDP files
   * @returns Object containing paths to the created files
   */
  async prepareForKDP(
    title: string,
    chapters: Chapter[],
    outputDir: string
  ): Promise<KDPPaths> {
    // Create KDP directory if it doesn't exist
    const kdpDir = path.join(outputDir, 'kdp');
    await fs.ensureDir(kdpDir);
    
    // Create sanitized filename
    const sanitizedTitle = title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    
    // Create HTML version for KDP
    const htmlPath = await this.createHTMLVersion(title, chapters, kdpDir, sanitizedTitle);
    
    // Create metadata file
    const metadataPath = await this.createMetadataFile(title, chapters, kdpDir, sanitizedTitle);
    
    // Generate a cover template
    const coverGenerator = new CoverGenerator();
    const coverPath = await coverGenerator.generateCover(title, outputDir, sanitizedTitle);
    
    return {
      htmlPath,
      metadataPath,
      coverPath,
      kdpDir
    };
  }
  
  /**
   * Creates an HTML version of the ebook suitable for KDP
   */
  private async createHTMLVersion(
    title: string,
    chapters: Chapter[],
    kdpDir: string,
    sanitizedTitle: string
  ): Promise<string> {
    const htmlPath = path.join(kdpDir, `${sanitizedTitle}.html`);
    
    // Create HTML content with proper Kindle formatting
    let htmlContent = `<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head>
  <title>${this.escapeHtml(title)}</title>
  <meta charset="utf-8" />
  <style>
    body {
      font-family: "Bookerly", serif;
      line-height: 1.5;
      margin: 0;
      padding: 0;
    }
    h1 {
      font-size: 2em;
      text-align: center;
      margin-top: 2em;
      margin-bottom: 1em;
    }
    h2 {
      font-size: 1.5em;
      margin-top: 1.5em;
      margin-bottom: 0.5em;
    }
    h3 {
      font-size: 1.2em;
      margin-top: 1.2em;
      margin-bottom: 0.3em;
    }
    p {
      margin-top: 0.5em;
      margin-bottom: 0.5em;
      text-indent: 1.5em;
    }
    .title-page {
      text-align: center;
      margin-top: 30%;
    }
    .chapter {
      page-break-before: always;
    }
    .toc {
      page-break-before: always;
    }
  </style>
</head>
<body>
  <div class="title-page">
    <h1>${this.escapeHtml(title)}</h1>
    <p>Generated with EBooker</p>
    <p>${new Date().toLocaleDateString()}</p>
  </div>
  
  <div class="toc">
    <h2>Table of Contents</h2>
    <nav epub:type="toc">
      <ol>`;
    
    // Add TOC entries
    chapters.forEach((chapter, index) => {
      htmlContent += `
        <li><a href="#chapter-${index + 1}">${this.escapeHtml(chapter.title)}</a></li>`;
    });
    
    htmlContent += `
      </ol>
    </nav>
  </div>`;
    
    // Add chapters
    chapters.forEach((chapter, index) => {
      htmlContent += `
  <div id="chapter-${index + 1}" class="chapter">
    <h2>${this.escapeHtml(chapter.title)}</h2>
    ${this.convertMarkdownToHtml(chapter.content)}
  </div>`;
    });
    
    htmlContent += `
</body>
</html>`;
    
    await fs.writeFile(htmlPath, htmlContent);
    return htmlPath;
  }
  
  /**
   * Creates a metadata file with KDP publishing information
   */
  private async createMetadataFile(
    title: string,
    chapters: Chapter[],
    kdpDir: string,
    sanitizedTitle: string
  ): Promise<string> {
    const metadataPath = path.join(kdpDir, `${sanitizedTitle}_metadata.txt`);
    
    // Calculate approximate word count
    const totalContent = chapters.map(c => c.content).join(' ');
    const wordCount = totalContent.split(/\s+/).length;
    
    const metadata = `Title: ${title}
Word Count: ${wordCount}
Chapter Count: ${chapters.length}
Date Generated: ${new Date().toISOString()}

KDP Publishing Instructions:
---------------------------
1. Log in to your KDP account at https://kdp.amazon.com
2. Click on "Create a New Book"
3. Select "Kindle eBook"
4. Fill in the book details (title, description, keywords, etc.)
5. Upload the HTML file (${path.basename(sanitizedTitle)}.html) as your manuscript
6. Preview the book to ensure proper formatting
7. Set your pricing and publish

Note: You may need to create a cover image separately. KDP requires a cover image
with dimensions of at least 1600x2560 pixels.
`;
    
    await fs.writeFile(metadataPath, metadata);
    return metadataPath;
  }
  
  /**
   * Simple markdown to HTML conversion for basic formatting
   */
  private convertMarkdownToHtml(markdown: string): string {
    let html = markdown
      // Headers
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      
      // Bold and italic
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      
      // Lists
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      
      // Links
      .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>')
      
      // Paragraphs (this is simplified)
      .replace(/^(?!<[hl]|<li).+$/gm, '<p>$&</p>');
    
    // Wrap lists
    html = html.replace(/(<li>.*<\/li>\n)+/g, '<ul>$&</ul>');
    
    return html;
  }
  
  /**
   * Escape HTML special characters
   */
  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

/**
 * Result of KDP preparation
 */
// Using KDPPaths from ../types.ts instead of local interface
