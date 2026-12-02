# 🎙️ EDI Voice Model 2025 - Real-Time Multilingual RAG Voice Assistant & Admin Management Panel

An end-to-end, high-performance voice assistant and content management platform engineered for **VIT Pune** college information. Built with **Groq Whisper API (Speech-to-Text)**, **Cohere 1024D Multilingual Embeddings**, **MongoDB**, **FAISS C++ Vector Store**, **Groq LLM (Witty Roast & Factual Persona)**, **ElevenLabs Multilingual V2 (Text-to-Speech)**, and a modern **React 19 Admin Panel**.

---

## 📚 Deep-Dive Documentation

For exhaustive technical details regarding the **Admin Management Site**, **PDF/Word Document Extraction Pipeline**, **Text Chunking Strategy**, **Cohere 1024D Vector Embeddings**, **FAISS Similarity Search Engine**, **Hot-Reload Sync System**, and complete **Library Breakdown**, please see:

👉 **[ADMIN_PANEL_AND_RAG_DOCUMENTATION.md](file:///e:/EDI_VOICE_MODEL_2025_/ADMIN_PANEL_AND_RAG_DOCUMENTATION.md)**

---

## 🚀 Key Features

* **Real-time Voice Pipeline**: Bi-directional streaming over WebSocket (`Socket.IO`) or HTTP REST endpoints.
* **Fast Speech-to-Text**: Powered by Groq Whisper API (`whisper-large-v3`), executing in 200–500ms with support for 99+ languages.
* **Multilingual RAG Engine**: Cohere `embed-multilingual-v3.0` generating 1024-dimensional floating point vectors stored in MongoDB and indexed by native C++ **FAISS** (`faiss-node`).
* **Interactive Admin Management Site**: React 19 + Material UI DataGrid + TailwindCSS dashboard to manage:
  - Departments (CSE, IT, E&TC, Mechanical, AI&DS, Chemical, Civil)
  - Faculty Members & Contact Details
  - Degree Courses (B.Tech, M.Tech, Ph.D.) & Fee Structures
  - Campus Hostels, Fees, Mess Facilities & Amenities
  - Circulars, Exam Notices & Deadlines
  - Frequently Asked Questions (FAQs)
  - Document Upload Manager (PDF & Word `.docx` parser with drag-and-drop support up to 50MB)
* **Automated Hot-Reload & Sync**: Admin edits automatically generate new 1024D vector embeddings and rebuild the FAISS vector index in real time.
* **Expressive Unified LLM Persona**: Groq LLM (`llama-3.3-70b-versatile`) configured with an entertaining, witty roast persona that remains strictly grounded in official VIT Pune facts.
* **Speech Sanitization & Emotional Voice Output**: `cleanTextForSpeech()` strips markdown tables, asterisks, headers, and symbols before calling ElevenLabs Multilingual V2 (`eleven_multilingual_v2`) for natural audio responses.

---

## 🛠️ Tech Stack & Key Libraries

### Backend Stack (`Node.js` + `Express`)
* **Framework**: `express` `^4.21.1`
* **Database**: `mongodb` `^7.0.0` (Host: `mongodb://localhost:27017/edi_voice_rag`)
* **Vector Index**: `faiss-node` `^0.5.1` (Facebook AI Similarity Search - Native C++ bindings)
* **Document Parsers**: `pdf-parse` `^1.1.1` (PDF parser), `mammoth` `^1.11.0` (Word `.docx` parser)
* **AI & Voice Services**:
  - `axios` `^1.7.7` for Groq Whisper STT API, Groq LLM API, Cohere Embeddings API, ElevenLabs TTS API
  - `socket.io` `^4.8.1` & `ws` `^8.18.0` for streaming WebSockets
  - `multer` `^1.4.5-lts.1` for file upload handling

### Frontend Admin Stack (`React 19` + `Vite`)
* **UI & Core**: `react` `^19.1.1`, `vite` `^7.1.7`
* **Styling & Icons**: `tailwindcss` `^3.4.0`, `lucide-react` `^0.553.0`
* **Data Grids & Controls**: `@mui/x-data-grid` `^8.20.0`, `@mui/material` `^7.3.5`
* **Animations**: `framer-motion` `^12.23.24`

---

## ⚙️ Environment Configuration (`.env`)

```env
# Server Config
PORT=3000
NODE_ENV=development
CORS_ORIGIN=*

# Groq API Keys (STT & LLM)
GROQ_API_KEY=your_groq_api_key
GROQ_WHISPER_MODEL=whisper-large-v3
GROQ_LLM_MODEL=llama-3.3-70b-versatile

# Cohere API Key (Embeddings)
COHERE_API_KEY=your_cohere_api_key
COHERE_MODEL=embed-multilingual-v3.0
VECTOR_DIMENSION=1024

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/edi_voice_rag
MONGODB_DB_NAME=edi_voice_rag

# ElevenLabs API Key (TTS)
ELEVENLABS_API_KEY=your_elevenlabs_api_key
ELEVENLABS_VOICE_ID=EXAVITQu4vr4xnSDxMaL
ELEVENLABS_MODEL_ID=eleven_multilingual_v2

# FAISS Vector Index Path
FAISS_INDEX_PATH=./data/rag.index
```

---

## ⚡ Quick Start

### 1. Install Backend & Frontend Dependencies

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd frontend_Module_EDI_VOICE_25
npm install
cd ..
```

### 2. Index Canonical Knowledge Base & Build FAISS Index

```bash
# Populate MongoDB database with canonical VIT Pune data
node scripts/populateRealVITPuneData.js

# Build 1024D embeddings and initialize FAISS index file
node scripts/indexAllDataToRAG.js
```

### 3. Run Backend & Frontend Servers

```bash
# Start backend server (Port 3000)
npm run dev

# In a separate terminal, start frontend Admin Panel (Port 5173)
cd frontend_Module_EDI_VOICE_25
npm run dev
```

### 4. Run Automated Smoke Tests

```bash
npm test
```

---

## 📡 Key API Endpoints

* `POST /api/admin/login` - Admin Login (`admin` / `admin123`)
* `GET /api/admin/system/stats` - Fetch live counts for Documents, MongoDB Embeddings, and FAISS Vectors
* `POST /api/admin/system/full-reindex` - Trigger full database & FAISS re-indexing
* `POST /api/admin/documents/upload` - Upload PDF or `.docx` file (up to 50MB)
* `POST /api/voice/process` - Complete Voice Pipeline (`Voice → Text → Vector RAG → Voice`)
* `POST /api/voice/text` - Text RAG Pipeline (`Text → Vector RAG → Voice`)
* `GET /api/voice/health` - Health check status for all active services

---

## 📄 License

ISC License
