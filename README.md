# EBooker - AI-Powered Ebook Generator

A TypeScript application that uses OpenAI's GPT models to generate complete ebooks on any topic.

## Features

- Generate complete ebooks on any topic
- Automatically create a title and table of contents
- Generate comprehensive chapter content
- Output in Markdown or PDF format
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

Run the application:

```bash
npm start
```

Follow the prompts to:
1. Enter a topic for your ebook
2. Provide a title (or let AI generate one)
3. Specify the number of chapters
4. Choose output format (markdown or pdf)

The generated ebook will be saved in the `output` directory.

## Example

```
Welcome to EBooker - AI-powered ebook generator
Enter the topic for your ebook: Sustainable Urban Gardening
Enter a title for your ebook (or press enter to generate one): 
How many chapters would you like? (default: 5): 7
Choose output format (markdown/pdf) [default: pdf]: pdf

Generating your ebook on "Sustainable Urban Gardening"...
Generating chapter 1/7: Introduction to Sustainable Urban Gardening
Generating chapter 2/7: Planning Your Urban Garden Space
...

Success! Your ebook has been saved to: /path/to/ebooker/output/the_complete_guide_to_sustainable_urban_gardening.pdf
```

## License

ISC
