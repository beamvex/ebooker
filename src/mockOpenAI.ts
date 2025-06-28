/**
 * This file provides a mock implementation of the OpenAI API for testing purposes
 * without requiring an actual API key.
 */

export class MockOpenAI {
  // Store generated chapter titles for consistent responses
  private static generatedChapterTitles: string[] = [];
  private static bookTitle: string = '';
  
  chat = {
    completions: {
      create: async (params: any) => {
        console.log('Mock OpenAI API call with params:', JSON.stringify(params, null, 2));
        
        // Extract the user's query
        const userMessage = params.messages.find((m: any) => m.role === 'user')?.content || '';
        
        // Generate mock responses based on the request type
        let response = '';
        
        if (userMessage.includes('title')) {
          // Generate book title
          const topic = extractTopic(userMessage);
          MockOpenAI.bookTitle = `The Complete Guide to ${topic}`;
          response = MockOpenAI.bookTitle;
        } else if (userMessage.includes('table of contents')) {
          // Generate chapter titles
          const chapterCount = extractChapterCount(userMessage);
          const topic = extractTopic(userMessage);
          MockOpenAI.generatedChapterTitles = generateChapterTitles(topic, chapterCount);
          response = MockOpenAI.generatedChapterTitles.join('\n');
          
          console.log(`Generated ${MockOpenAI.generatedChapterTitles.length} chapter titles:`);
          MockOpenAI.generatedChapterTitles.forEach((title, i) => {
            console.log(`Chapter ${i+1}: ${title}`);
          });
        } else if (userMessage.includes('Write chapter')) {
          // Generate chapter content
          const chapterNumber = extractChapterNumber(userMessage);
          const chapterIndex = chapterNumber - 1;
          
          // Use stored chapter title if available, otherwise extract from message
          let chapterTitle;
          if (MockOpenAI.generatedChapterTitles.length > 0 && chapterIndex < MockOpenAI.generatedChapterTitles.length) {
            chapterTitle = MockOpenAI.generatedChapterTitles[chapterIndex];
          } else {
            chapterTitle = extractChapterTitle(userMessage);
          }
          
          console.log(`Generating content for Chapter ${chapterNumber}: ${chapterTitle}`);
          response = generateMockChapterContent(chapterTitle);
        }
        
        return {
          choices: [
            {
              message: {
                content: response
              }
            }
          ]
        };
      }
    }
  };
}

// Helper functions
function extractTopic(message: string): string {
  const match = message.match(/about ([^".,]+)/);
  return match ? match[1] : 'the given topic';
}

function extractChapterCount(message: string): number {
  const match = message.match(/with exactly (\d+) chapters/);
  return match ? parseInt(match[1]) : 5;
}

function extractChapterTitle(message: string): string {
  const match = message.match(/titled "([^"]+)"/);
  return match ? match[1] : 'Chapter Title';
}

function extractChapterNumber(message: string): number {
  const match = message.match(/Write chapter (\d+)/);
  return match ? parseInt(match[1]) : 1;
}

function generateChapterTitles(topic: string, chapterCount: number): string[] {
  const chapters = [
    `Introduction to ${topic}`,
    `History of ${topic}`,
    `Key Concepts in ${topic}`,
    `Advanced ${topic} Techniques`,
    `Future Trends in ${topic}`,
    `Practical Applications of ${topic}`,
    `Case Studies in ${topic}`,
    `${topic} Best Practices`,
    `Challenges and Solutions in ${topic}`,
    `Conclusion: The Future of ${topic}`
  ];
  
  return chapters.slice(0, chapterCount);
}

function generateMockChapterContent(chapterTitle: string): string {
  return `# ${chapterTitle}

## Introduction
This chapter explores the fascinating world of ${chapterTitle.toLowerCase()}. We'll dive deep into the core concepts and provide practical insights.

## Key Concepts
When studying ${chapterTitle.toLowerCase()}, it's important to understand several fundamental principles:

1. **First Principle**: Lorem ipsum dolor sit amet, consectetur adipiscing elit.
2. **Second Principle**: Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
3. **Third Principle**: Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.

## Practical Applications
Let's explore some real-world applications:

### Example 1
This example demonstrates how to apply the first principle in a practical scenario.

### Example 2
Here we see how the second principle can be leveraged for optimal results.

## Advanced Techniques
For those looking to master ${chapterTitle.toLowerCase()}, consider these advanced techniques:

1. Technique Alpha: Combines multiple principles for enhanced outcomes
2. Technique Beta: Optimizes resource utilization while maintaining quality
3. Technique Gamma: Accelerates implementation without sacrificing accuracy

## Summary
In this chapter, we've covered the essential aspects of ${chapterTitle.toLowerCase()} and provided practical guidance for implementation. The next chapter will build upon these concepts to explore more advanced topics.
`;
}
