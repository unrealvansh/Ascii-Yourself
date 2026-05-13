# Ascii Yourself

A real-time webcam-to-ASCII-art converter built with React + Vite. Features AI-powered scene analysis using the Gemini API.

## Features

- **Live ASCII Rendering** — Converts your camera feed into ASCII art in real-time
- **Multiple Modes** — Matrix, B&W, Retro (amber), and full-color palettes
- **Character Sets** — Simple, complex, binary, and block characters
- **Adjustable Controls** — Font size, brightness, and contrast sliders
- **AI Analysis** — Capture a frame and get an AI-generated scene description via Gemini
- **Sound Effects** — Ambient audio and interaction feedback using Web Audio API
- **Screenshot Export** — Save your ASCII art as PNG

## Setup

**Prerequisites:** Node.js 18+

1. Install dependencies:
   ```
   npm install
   ```
2. Create a `.env.local` file in the project root with your Gemini API key:
   ```
   GEMINI_API_KEY=your_api_key_here
   ```
3. Start the dev server:
   ```
   npm run dev
   ```

## Deployment

Build the production bundle:
```
npm run build
```

The output will be in the `dist/` folder. Deploy to any static hosting (Vercel, Netlify, etc).

**Important:** Set the `GEMINI_API_KEY` environment variable in your hosting platform's settings.

## Tech Stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS (CDN)
- Google Gemini API (`@google/genai`)
- Lucide React (icons)
- Web Audio API (sound effects)
