# EBooker - AI-Powered Ebook Generator

A TypeScript application that uses OpenAI's GPT models to generate complete ebooks on any topic, with support for Kindle Direct Publishing (KDP) preparation.

## Features

- Generate complete ebooks on any topic
- Automatically create a title and table of contents
- Generate comprehensive chapter content
- Output in Markdown, PDF, or KDP-ready format
- Prepare files for Amazon Kindle Direct Publishing (KDP)
- Generate HTML cover templates
- Simple command-line interface

## Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher)
- OpenAI API key

## Installation

1. Clone this repository or download the source code
2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file in the root directory and add your OpenAI API key:

```
OPENAI_API_KEY=your_openai_api_key_here
```

## Usage

### Interactive Mode

Run the application:

```bash
npm start
```

Follow the prompts to:
1. Enter a topic for your ebook
2. Provide a title (or let AI generate one)
3. Specify the number of chapters
4. Choose output format (markdown, pdf, or kdp)

### Command-Line Arguments

You can also generate ebooks directly using command-line arguments:

```bash
# Generate a KDP ebook with default settings
npm start -- --kdp --topic="JavaScript Programming"

# Specify title and chapter count
npm start -- --kdp --topic="JavaScript Programming" --title="The Complete Guide to JavaScript" --chapters=10

# Use mock mode for testing without API calls
npm start -- --kdp --topic="JavaScript Programming" --mock
```

The generated ebook will be saved in the `output` directory. If you choose the KDP format, additional files for Kindle Direct Publishing will be created in the `output/kdp` directory.

## Example

```
Welcome to EBooker - AI-powered ebook generator
Enter the topic for your ebook: Sustainable Urban Gardening
Enter a title for your ebook (or press enter to generate one): 
How many chapters would you like? (default: 5): 7
Choose output format (markdown/pdf/kdp) [default: pdf]: kdp

Generating your ebook on "Sustainable Urban Gardening"...
Generating chapter 1/7: Introduction to Sustainable Urban Gardening
Generating chapter 2/7: Planning Your Urban Garden Space
...

Success! Your ebook has been saved to: /path/to/ebooker/output/kdp/the_complete_guide_to_sustainable_urban_gardening.html

KDP Publishing Files:
- HTML Manuscript: /path/to/ebooker/output/kdp/the_complete_guide_to_sustainable_urban_gardening.html
- Cover Template: /path/to/ebooker/output/kdp/the_complete_guide_to_sustainable_urban_gardening_cover.html
- Publishing Guide: /path/to/ebooker/output/kdp/the_complete_guide_to_sustainable_urban_gardening_metadata.txt

## KDP Publishing

If you choose the `kdp` output format, the following files will be generated in the `output/kdp` directory:

1. **HTML Manuscript** - This is the main content file that you'll upload to KDP.
2. **Cover Template** - An HTML file that you can use to create a cover image.
3. **Publishing Guide** - A text file with metadata and publishing instructions.

### Manual Publishing to Amazon KDP

1. Go to [KDP.amazon.com](https://kdp.amazon.com) and sign in
2. Click "Create a New Book" and select "Kindle eBook"
3. Fill in your book details and upload the HTML file as your manuscript
4. Create a cover image using the provided template (see COVER_INSTRUCTIONS.md)
5. Set your pricing and publish

### Automatic Publishing to Amazon KDP

EBooker includes an automated KDP publishing tool that can handle the entire publishing process for you:

```bash
npm run publish:kdp
```

The tool will:

1. Guide you through providing your KDP/Amazon credentials
2. Ask for the path to your generated KDP files
3. Help you create and upload a cover image
4. Fill in book details automatically
5. Upload your manuscript and cover
6. Set pricing and publish your book

You can also provide some parameters directly:

```bash
npm run publish:kdp -- --html=/path/to/manuscript.html --cover=/path/to/cover.jpg
```

#### Security Note

For convenience, you can add your KDP credentials to your `.env` file:

```
KDP_EMAIL=your_amazon_email@example.com
KDP_PASSWORD=your_amazon_password
```

However, be careful not to commit this file to any public repositories.

## Mock Mode

If you don't have an OpenAI API key or want to test the application without making API calls, you can use the mock mode:

```bash
npm run mock
```

This will use pre-defined responses instead of calling the OpenAI API.

## KDP Publishing

When you select the `kdp` output format, EBooker will generate the following files:

1. **HTML Manuscript** - A properly formatted HTML file that can be uploaded directly to KDP
2. **Cover Template** - An HTML template that can be used to create a cover image
3. **Publishing Guide** - A text file with metadata and instructions for publishing

These files are designed to make the KDP publishing process as smooth as possible. Follow the instructions provided after generation to publish your ebook on Amazon.

## License

ISC
