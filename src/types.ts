/**
 * Options for generating an ebook
 */
export interface EbookOptions {
  topic: string;
  title?: string;
  chapterCount: number;
  outputFormat: 'markdown' | 'pdf' | 'kdp';
}

/**
 * KDP preparation result paths
 */
export interface KDPPaths {
  htmlPath: string;
  metadataPath: string;
  coverPath: string;
  kdpDir: string;
}

/**
 * Result of ebook generation
 */
export interface EbookResult {
  title: string;
  chapters: Chapter[];
  outputPath: string;
  kdpPaths?: KDPPaths;
}

/**
 * Represents a chapter in the ebook
 */
export interface Chapter {
  title: string;
  content: string;
}
