import * as fs from 'fs-extra';
import * as path from 'path';

/**
 * Simple HTML-based cover generator for KDP ebooks
 */
export class CoverGenerator {
  /**
   * Generates a simple HTML cover file that can be used for KDP publishing
   * 
   * @param title The title of the ebook
   * @param outputDir The directory to save the cover file
   * @param sanitizedTitle Sanitized title for filename
   * @returns Path to the generated cover HTML file
   */
  async generateCover(
    title: string,
    outputDir: string,
    sanitizedTitle: string
  ): Promise<string> {
    const kdpDir = path.join(outputDir, 'kdp');
    await fs.ensureDir(kdpDir);
    
    const coverPath = path.join(kdpDir, `${sanitizedTitle}_cover.html`);
    
    // Generate a simple HTML cover with the title
    // This is a basic template - for production use, you'd want to use a proper design tool
    const coverHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${this.escapeHtml(title)} - Cover</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      width: 1600px;
      height: 2560px;
      background: linear-gradient(135deg, #1a2a6c, #b21f1f, #fdbb2d);
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      font-family: 'Arial', sans-serif;
      color: white;
      text-align: center;
    }
    .cover-container {
      width: 80%;
      padding: 40px;
      background-color: rgba(0, 0, 0, 0.5);
      border-radius: 20px;
    }
    h1 {
      font-size: 80px;
      margin-bottom: 40px;
      text-shadow: 2px 2px 8px rgba(0, 0, 0, 0.5);
    }
    .subtitle {
      font-size: 40px;
      margin-bottom: 60px;
      font-style: italic;
    }
    .author {
      font-size: 50px;
      margin-top: 60px;
    }
    .note {
      position: absolute;
      bottom: 20px;
      font-size: 24px;
      color: rgba(255, 255, 255, 0.7);
    }
  </style>
</head>
<body>
  <div class="cover-container">
    <h1>${this.escapeHtml(title)}</h1>
    <div class="subtitle">A Comprehensive Guide</div>
    <div class="author">Generated with EBooker</div>
  </div>
  <div class="note">
    <p>Generated on ${new Date().toLocaleDateString()}</p>
    <p>This is a simple cover template. For publishing, consider creating a professional cover design.</p>
  </div>
</body>
</html>`;
    
    await fs.writeFile(coverPath, coverHtml);
    
    // Also create a README file with instructions on how to convert the HTML to an image
    const readmePath = path.join(kdpDir, 'COVER_INSTRUCTIONS.md');
    const readmeContent = `# Cover Image Instructions

The file \`${path.basename(coverPath)}\` is an HTML template for your ebook cover.

To convert it to a proper image file for KDP:

1. Open the HTML file in a web browser
2. Take a screenshot of the page (or use a browser extension to capture the full page)
3. Crop and save the image as a JPG or PNG file
4. Ensure the dimensions are at least 1600x2560 pixels (KDP requirement)

Alternatively, consider using a professional design tool like Canva, Adobe Photoshop, or hiring a designer to create a professional cover.

## KDP Cover Requirements

- Minimum dimensions: 1600 x 2560 pixels
- Recommended ratio: 1:1.6
- File format: JPEG or TIFF
- Color space: RGB (not CMYK)
`;
    
    await fs.writeFile(readmePath, readmeContent);
    
    return coverPath;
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
