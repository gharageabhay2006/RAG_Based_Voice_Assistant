# RAG-Based Multilingual Voice Assistant

> Real time multilingual voice assistant for college

An end-to-end, real-time multilingual Retrieval-Augmented Generation (RAG) voice assistant and admin content management portal built with **Node.js**, **Express**, **MongoDB**, **React 19**, **Groq Whisper (STT)**, **Cohere Embeddings**, **Groq LLM**, and **ElevenLabs (TTS)**.

## Features

- **Real-Time Voice & Text Pipeline**: Supports both voice input (browser microphone -> 16kHz PCM WAV -> STT -> RAG -> TTS) and text chat over HTTP REST and Socket.IO WebSockets.
- **Tap-to-Speak & Hold-to-Speak Mic Controls**: Browser recorder with auto-gain normalization and clean WAV encoding.
- **Multilingual Support**: Speech recognition, RAG retrieval, and audio responses across English, Hindi, Marathi, and Hinglish.
- **Vector RAG Engine**: Uses Cohere 1024D embeddings stored in MongoDB (`edi_voice_rag`) and cosine similarity vector search (`faissService.js`).
- **Admin Content Management Portal**: React 19 + Material UI dashboard to manage departments, faculty, courses, hostels, notices, FAQs, and PDF/DOCX uploads with automatic re-indexing.

## Tech Stack

- **Backend (`backend/`)**: Node.js, Express, Socket.IO, MongoDB, Axios, Multer, `pdf-parse`, `mammoth`, `tiktoken`
- **Frontend (`front/`)**: React 19, Vite, TailwindCSS, Material UI (`@mui/material`, `@mui/x-data-grid`), Framer Motion, Lucide React
- **AI & Voice Services**: Groq Whisper (`whisper-large-v3`), Cohere Embeddings (`embed-english-v3.0`), Groq LLM, ElevenLabs TTS

## Project Structure

```text
RAG_BASED_VOICE_ASSISTANCE/
├── backend/          # Express API, Socket.IO, RAG & voice services, seed scripts
│   ├── controllers/
│   ├── data/
│   ├── middleware/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── test/
│   └── utils/
└── front/            # React 19 + Vite frontend & Admin Portal
    └── src/
```

## Installation & Setup

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB running locally on `mongodb://localhost:27017/`
- API keys for Groq, Cohere, and ElevenLabs (and optionally Gemini)

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../front
npm install
```

### 2. Configure Environment Variables

Copy the example environment file and add your API keys:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` with your `GROQ_API_KEY`, `COHERE_API_KEY`, `ELEVENLABS_API_KEY`, and MongoDB settings.

### 3. Populate Knowledge Base & Build Vector Index

```bash
cd backend
node scripts/populateRealVITPuneData.js
node scripts/indexAllDataToRAG.js
```

## Usage

### Start the Backend (`http://localhost:3000`)

```bash
cd backend
npm start
# or for development auto-reload:
npm run dev
```

### Start the Frontend (`http://localhost:5173`)

```bash
cd front
npm run dev
```

Open `http://localhost:5173` in your browser to use the **Voice AI Assistant** or **Content Portal**.

### Run Backend Smoke Tests

```bash
cd backend
npm test
```
