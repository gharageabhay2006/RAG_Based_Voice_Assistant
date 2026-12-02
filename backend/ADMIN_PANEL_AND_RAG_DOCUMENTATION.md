# 📘 Admin Panel, Vector Embeddings & Document Extraction Documentation

This comprehensive documentation details the architecture, design, library stack, document extraction pipeline, vector embedding mechanics, FAISS index management, hot-reload synchronization, and Admin Management Panel of the **EDI Voice Model 2025** project.

---

## 📑 Table of Contents
1. [Overview & Architecture](#1-overview--architecture)
2. [Complete Library & Tech Stack Breakdown](#2-complete-library--tech-stack-breakdown)
3. [Admin Panel Capabilities & UI Architecture](#3-admin-panel-capabilities--ui-architecture)
4. [Document Extraction & Text Cleaning Pipeline](#4-document-extraction--text-cleaning-pipeline)
5. [Text Chunking Strategy](#5-text-chunking-strategy)
6. [Vector Embedding Generation & Storage Mechanics](#6-vector-embedding-generation--storage-mechanics)
7. [FAISS Vector Store & Similarity Search](#7-faiss-vector-store--similarity-search)
8. [Real-time Hot-Reload & Re-indexing Engine](#8-real-time-hot-reload--re-indexing-engine)
9. [End-to-End Voice & Text RAG Pipeline](#9-end-to-end-voice--text-rag-pipeline)
10. [API Reference & WebSocket Specifications](#10-api-reference--websocket-specifications)

---

## 1. Overview & Architecture

The **EDI Voice Model 2025** is an enterprise-grade, real-time multilingual voice assistant tailored for **VIT Pune** college information. The system seamlessly combines:
* **Admin Data Management**: Admin dashboard to manage college entities (Departments, Faculty, Courses, Hostels, Notices, FAQs) and raw PDF/Word documents.
* **Document Extraction & Chunking**: Automatic text parsing from raw PDFs and Word `.docx` files.
* **Vector RAG (Retrieval-Augmented Generation)**: Cohere 1024D Multilingual Embeddings + MongoDB Document Store + FAISS Native C++ Vector Search.
* **LLM Engine**: Groq `llama-3.3-70b-versatile` with an expressive, witty roast persona grounded strictly in official knowledge base data.
* **STT & TTS**: Groq Whisper API (`whisper-large-v3`) for Speech-to-Text and ElevenLabs Multilingual V2 (`eleven_multilingual_v2`) for voice output.

```
┌────────────────────────────────────────────────────────────────────────┐
│                          ADMIN PANEL UI                                │
│ (React 19 + Vite + TailwindCSS + Material-UI DataGrid + Lucide Icons)   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Admin Operations & PDF Uploads
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        EXPRESS BACKEND SERVER                          │
│                                                                        │
│ ┌────────────────────────┐  ┌──────────────────┐  ┌──────────────────┐ │
│ │  Document Extractor    │  │  Chunking Engine │  │  Embedding Engine│ │
│ │ (pdf-parse / mammoth)  │─►│ (~500 words/chunk│─►│(Cohere 1024D API)│ │
│ └────────────────────────┘  └──────────────────┘  └────────┬─────────┘ │
│                                                            │           │
│                                                            ▼           │
│ ┌────────────────────────┐                        ┌──────────────────┐ │
│ │  MongoDB Document DB   │◄───────────────────────│ FAISS C++ Index  │ │
│ │(edi_voice_rag database)│                        │  (rag.index file)│ │
│ └────────────────────────┘                        └──────────────────┘ │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ RAG Retrieval & Prompting
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                     REAL-TIME VOICE RAG PIPELINE                       │
│                                                                        │
│   User Voice ──► Groq Whisper STT ──► Intent Router & Vector RAG ──►    │
│   Groq LLM (Witty Roast Persona) ──► ElevenLabs Multilingual TTS ──► Voice │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Complete Library & Tech Stack Breakdown

### 2.1 Backend Libraries (`package.json`)

| Library / Package | Version | Purpose & Usage in Project |
| :--- | :--- | :--- |
| **`express`** | `^4.21.1` | Core HTTP Web Server framework providing RESTful API endpoints for voice, admin, documents, system health, and static file delivery. |
| **`mongodb`** | `^7.0.0` | Official native MongoDB driver for connecting to `mongodb://localhost:27017/edi_voice_rag`. Manages structured documents and embeddings. |
| **`faiss-node`** | `^0.5.1` | Native C++ bindings for Facebook AI Similarity Search (FAISS). Performs high-performance L2/Cosine similarity vector search in under 5 milliseconds. |
| **`pdf-parse`** | `^1.1.1` | Binary PDF document extractor. Parses raw text from `.pdf` files uploaded via the Admin Document Manager. |
| **`mammoth`** | `^1.11.0` | Microsoft Word `.docx` text parser. Extracts clean raw text from Word documents. |
| **`multer`** | `^1.4.5-lts.1` | Middleware for handling `multipart/form-data` uploads. Saves uploaded PDFs/Word docs to `./uploads/` and audio recordings for STT. |
| **`form-data`** | `^4.0.4` | Constructs multipart form payloads for external API calls (e.g. sending audio buffers to Groq Whisper STT API). |
| **`axios`** | `^1.7.7` | Promise-based HTTP client for external integrations: Groq Whisper API, Groq LLM API, Cohere Embeddings API, and ElevenLabs TTS API. |
| **`socket.io`** | `^4.8.1` | Real-time bi-directional WebSocket server. Enables real-time voice streaming (`voice:audio`, `voice:text`, `voice:stream`). |
| **`ws`** | `^8.18.0` | Barebones WebSocket protocol implementation for direct socket streams. |
| **`wavefile`** | `^11.0.0` | WAV audio parser used to inspect audio chunk headers, sample rates, channel counts, and bit depths. |
| **`dotenv`** | `^16.4.5` | Loads environment configuration parameters from `.env`. |
| **`tiktoken`** | `^1.0.22` | Tokenizer utility for calculating token counts and estimating LLM context window boundaries. |
| **`@google/generative-ai`** | `^0.21.0` | Google Gemini API SDK integration. |
| **`nodemon`** (dev) | `^3.1.7` | Development server utility that automatically restarts the Node process upon file changes. |

### 2.2 Frontend Libraries (`frontend_Module_EDI_VOICE_25/package.json`)

| Library / Package | Version | Purpose & Usage in Project |
| :--- | :--- | :--- |
| **`react` & `react-dom`** | `^19.1.1` | Component-based UI library powering the Admin Panel and Voice Assistant Frontend interface. |
| **`vite`** | `^7.1.7` | Next-generation frontend build system and dev server supporting Instant Hot Module Replacement (HMR). |
| **`tailwindcss`** | `^3.4.0` | Utility-first CSS framework for modern styling, custom cards, buttons, badges, grids, and dark modes. |
| **`@mui/material`** | `^7.3.5` | Material Design component primitives used for structured forms, dialogs, and navigation elements. |
| **`@mui/x-data-grid`** | `^8.20.0` | High-performance interactive data tables for Admin lists (Departments, Faculty, Courses, Hostels, Notices, FAQs). Features pagination, sorting, and inline search. |
| **`@mui/icons-material`**| `^7.3.5` | Material UI icon set. |
| **`lucide-react`** | `^0.553.0` | Icon set for modern Admin UI navigation (Dashboard, Folders, Upload, Trash, Refresh, Layers). |
| **`framer-motion`** | `^12.23.24` | Motion library powering dynamic page transitions, counter animations, and modal popups. |
| **`axios`** | `^1.7.9` | Frontend HTTP client for calling Admin backend API endpoints (`/api/admin/...`). |
| **`socket.io-client`** | `^4.8.1` | Client-side WebSocket integration for streaming audio and text to the backend server. |

---

## 3. Admin Panel Capabilities & UI Architecture

The Admin Panel is located at [frontend_Module_EDI_VOICE_25/src/admin](file:///e:/EDI_VOICE_MODEL_2025_/frontend_Module_EDI_VOICE_25/src/admin).

```
frontend_Module_EDI_VOICE_25/src/admin/
├── components/
│   ├── AdminHeader.jsx       # Header with logged-in user profile & full re-index status indicator
│   └── AdminSidebar.jsx      # Sidebar navigation (Dashboard, Departments, Faculty, Courses, Hostels, Notices, FAQs, Documents)
├── pages/
│   ├── Dashboard.jsx         # Live system statistics cards & Full Reindex action button
│   ├── Departments.jsx       # Manage engineering departments (CSE, IT, E&TC, Mech, AI&DS, etc.)
│   ├── Faculty.jsx           # Manage faculty members, designation, email, phone, specialization
│   ├── Courses.jsx           # Manage B.Tech / M.Tech degree programs, fees, intake capacity
│   ├── Hostels.jsx           # Manage campus hostels, capacity, fees, mess options, amenities
│   ├── Notices.jsx           # Manage campus circulars, exam dates, deadlines
│   ├── FAQs.jsx              # Manage official FAQ question & answer pairs
│   ├── DocumentManager.jsx   # Upload PDFs/DOCX, inspect uploaded file metadata, re-index or delete
│   └── Login.jsx             # Admin authentication login modal
```

### Key Admin Features:
1. **Live Dashboard Metrics**: Displays real-time counters fetched from `GET /api/admin/system/stats`:
   - **Total Documents**: Count of structured items + uploaded PDF/DOCX files.
   - **Total Embeddings**: Count of vectors stored in MongoDB (`rag_embeddings` collection).
   - **FAISS Vector Count**: Live count of indexed vectors inside the active FAISS C++ index (`rag.index`).
2. **System Actions - Full Reindex**: Triggers `POST /api/admin/system/full-reindex`, forcing a complete clean build of all embeddings from MongoDB collections and regenerating the FAISS index file.
3. **Document Manager**:
   - Accepts `.pdf` and `.docx` document uploads up to 50MB via drag-and-drop.
   - Shows human-readable file sizes (e.g., `45.20 KB`), exact extracted chunk counts, character lengths, and upload timestamps.
   - Supports individual file re-indexing (`POST /api/admin/documents/:id/reindex`) and file deletion (`DELETE /api/admin/documents/:id`).

---

## 4. Document Extraction & Text Cleaning Pipeline

When a user or admin uploads a file, or when raw data is stored, it passes through the extraction pipeline implemented in [extractionUtility.js](file:///e:/EDI_VOICE_MODEL_2025_/utils/extractionUtility.js).

```
  Uploaded PDF / DOCX File
            │
            ▼
┌───────────────────────┐
│ pdf-parse / mammoth   │  Extracts raw text string from binary buffer
└───────────┬───────────┘
            │
            ▼
┌───────────────────────┐
│ Text Sanitization     │  • Normalizes line breaks (\r\n -> \n)
│ (extractionUtility)   │  • Removes non-printable ASCII control chars
└───────────┬───────────┘  • Collapses multiple spaces & tabs into single space
            │              • Strips zero-width unicode characters
            ▼
   Clean Text String
```

### Extraction Logic Summary:
* **PDF Extraction (`pdf-parse`)**: Extracts pages sequentially, strips header/footer repeated artifacts, and removes null bytes (`\u0000`).
* **Word Document Extraction (`mammoth`)**: Extracts plain text from Microsoft Word XML nodes while preserving paragraph breaks.
* **Sanitization Function**:
  ```javascript
  function cleanExtractedText(text) {
    if (!text) return '';
    return text
      .replace(/\r\n/g, '\n')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '')
      .replace(/\t/g, ' ')
      .replace(/ {2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }
  ```

---

## 5. Text Chunking Strategy

Large documents and structured records are broken into smaller, semantically coherent text chunks before embedding generation. This is managed by [chunkingUtility.js](file:///e:/EDI_VOICE_MODEL_2025_/utils/chunkingUtility.js).

### Strategy Specifications:
* **Target Chunk Size**: ~500 words (~1,500 – 2,000 characters).
* **Chunk Overlap**: ~50 – 100 words (~200 – 300 characters). Overlap preserves cross-boundary semantic context so information split across chunk edges is not lost during vector similarity search.
* **Sentence Boundary Respect**: Chunks avoid splitting mid-sentence by seeking nearest punctuation delimiters (`.`, `?`, `!`, `\n`).

### Metadata Tagging:
Every generated chunk is attached to a metadata payload:
```json
{
  "chunk_id": "doc_65f12a3b_chunk_0",
  "doc_id": "doc_65f12a3b",
  "category": "hostels",
  "title": "VIT Pune Hostel Fees and Facilities 2025",
  "chunk_index": 0,
  "total_chunks": 3,
  "character_count": 1840,
  "word_count": 312
}
```

---

## 6. Vector Embedding Generation & Storage Mechanics

The vector embedding engine converts textual chunks into dense numerical vectors that encode semantic meaning. Managed by [embeddingService.js](file:///e:/EDI_VOICE_MODEL_2025_/services/embeddingService.js).

```
 Text Chunk ──► Cohere embed-multilingual-v3.0 API ──► 1024D Float32 Vector
                                                              │
                                  ┌───────────────────────────┴───────────────────────────┐
                                  ▼                                                       ▼
                      MongoDB Document Database                                FAISS C++ Vector Store
                  `rag_embeddings` collection                                   `./data/rag.index` file
```

### Key Parameters:
* **Embedding API**: Cohere Embed API (`https://api.cohere.com/v1/embed`).
* **Model**: `embed-multilingual-v3.0` (Supports English, Hindi, Marathi, Hinglish seamlessly).
* **Vector Dimension**: **1024 dimensions** (`Float32Array[1024]`).
* **Input Type**: `search_document` for indexing chunks; `search_query` for runtime queries.

### MongoDB Schema (`rag_embeddings` collection):
```javascript
{
  _id: ObjectId("..."),
  doc_id: "department_cse",
  chunk_id: "department_cse_chunk_0",
  title: "Computer Engineering Department",
  category: "departments",
  text: "The Computer Engineering Department at VIT Pune offers B.Tech with an intake of 240 seats...",
  vector: [0.0241, -0.0512, 0.0891, ...], // 1024 floats
  metadata: { ... },
  createdAt: ISODate("2026-09-23T06:00:00Z")
}
```

---

## 7. FAISS Vector Store & Similarity Search

Facebook AI Similarity Search (FAISS) provides the C++ vector search index. Managed by [faissService.js](file:///e:/EDI_VOICE_MODEL_2025_/services/faissService.js) and [vectorStore.js](file:///e:/EDI_VOICE_MODEL_2025_/services/vectorStore.js).

### Technical Specifications:
* **Library**: `faiss-node` C++ native addon.
* **Index Type**: `IndexFlatL2` (Exact L2 distance search across 1024 dimensions).
* **Index File Path**: `./data/rag.index` (persisted to disk).
* **Query Latency**: < 5ms for top-K retrieval.
* **Top-K Retrieval**: Returns top $k=3$ nearest chunks with similarity scores.

### Search & Filtering Flow:
1. User query text is converted to a 1024D `search_query` vector via Cohere API.
2. FAISS performs L2 distance search (`index.search(queryVector, k)`), returning matching vector IDs and distances.
3. Distances are converted to similarity scores:
   $$\text{Score} = \frac{1}{1 + \text{L2 Distance}}$$
4. Chunks with $\text{Score} < 0.10$ are filtered out as low confidence.
5. High-confidence matching chunks are fetched directly from MongoDB and passed to the LLM context window.

---

## 8. Real-time Hot-Reload & Re-indexing Engine

Whenever any admin updates or creates an entity (e.g., adding a new Course or uploading a PDF), the system triggers [hotReloadService.js](file:///e:/EDI_VOICE_MODEL_2025_/services/hotReloadService.js).

```
   Admin Action (Create / Update / Delete Entity)
                        │
                        ▼
       `hotReloadService.reindexItem(item)`
                        │
       ┌────────────────┴────────────────┐
       ▼                                 ▼
 Delete old item chunks           Chunk & Embed new content
  from MongoDB & FAISS             via Cohere 1024D API
       └────────────────┬────────────────┘
                        ▼
         Write new vectors to MongoDB
                        │
                        ▼
     Reload FAISS vector index in memory
                        │
                        ▼
       Persist `./data/rag.index` to disk
```

### Full Re-index Endpoint (`POST /api/admin/system/full-reindex`):
1. Scans all MongoDB structured collections (`departments`, `faculty`, `courses`, `hostels`, `notices`, `faqs`, `documents`).
2. Clears the existing `rag_embeddings` collection and deletes `./data/rag.index`.
3. Re-chunks all items and generates 1024D embeddings in parallel batches.
4. Rebuilds the FAISS vector index and saves it to disk.
5. Updates live system counters on the Admin Dashboard.

---

## 9. End-to-End Voice & Text RAG Pipeline

```
 User Voice / Text Input
           │
           ├─► Audio Buffer? ─► Groq Whisper API (whisper-large-v3) ─► Transcribed Text
           │
           ▼
 Conversational Intent Router
 (Checks greetings: "hi", "namaste", "hello")
           │
           ├──► [Greeting Match] ──► Direct Witty Conversational Reply (Bypasses RAG)
           │
           └──► [Knowledge Query]
                     │
                     ▼
            Cohere Embeddings API (1024D)
                     │
                     ▼
            FAISS Similarity Search (Top-3)
                     │
                     ▼
            MongoDB Document Retrieval
                     │
                     ▼
            Groq LLM (llama-3.3-70b-versatile)
            (System Prompt: Expressive, witty roast persona; strictly KB-grounded)
                     │
                     ▼
            `cleanTextForSpeech()` Sanitizer
            (Strips markdown tables, asterisks, hash headers, URLs)
                     │
                     ▼
            ElevenLabs Multilingual V2 TTS (EXAVITQu4vr4xnSDxMaL)
                     │
                     ▼
            Audio Stream output (MP3 / Base64) to User
```

---

## 10. API Reference & WebSocket Specifications

### Admin REST Endpoints (`/api/admin`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/admin/login` | Authenticate admin user (`admin` / `admin123`) and return session token. |
| `GET` | `/api/admin/system/stats` | Return counts of documents, MongoDB embeddings, and FAISS vectors. |
| `POST` | `/api/admin/system/full-reindex` | Trigger clean full re-index of all MongoDB data into FAISS. |
| `GET` | `/api/admin/departments` | Fetch list of all college departments. |
| `POST` | `/api/admin/departments` | Create/update a department (triggers auto hot-reload). |
| `DELETE`| `/api/admin/departments/:id` | Delete a department and remove its vectors from FAISS. |
| `GET` | `/api/admin/faculty` | Fetch faculty members list. |
| `POST` | `/api/admin/faculty` | Create/update a faculty profile (triggers auto hot-reload). |
| `GET` | `/api/admin/courses` | Fetch degree courses list. |
| `POST` | `/api/admin/courses` | Create/update a course (triggers auto hot-reload). |
| `GET` | `/api/admin/hostels` | Fetch hostel details list. |
| `POST` | `/api/admin/hostels` | Create/update a hostel entry (triggers auto hot-reload). |
| `GET` | `/api/admin/notices` | Fetch circulars/notices list. |
| `POST` | `/api/admin/notices` | Create/update a notice entry (triggers auto hot-reload). |
| `GET` | `/api/admin/faqs` | Fetch FAQ pairs. |
| `POST` | `/api/admin/faqs` | Create/update an FAQ pair (triggers auto hot-reload). |
| `GET` | `/api/admin/documents` | Fetch all uploaded PDF/Word documents with chunk metadata. |
| `POST` | `/api/admin/documents/upload` | Upload PDF or `.docx` file (up to 50MB) and extract/index text. |
| `POST` | `/api/admin/documents/:id/reindex` | Re-extract text and regenerate embeddings for a single file. |
| `DELETE`| `/api/admin/documents/:id` | Delete uploaded document and purge its vectors from FAISS. |

### Voice & RAG API Endpoints (`/api/voice`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/voice/process` | Audio input pipeline: `Voice → Whisper STT → Vector RAG → ElevenLabs TTS → Audio Output`. |
| `POST` | `/api/voice/text` | Text input pipeline: `Text → Vector RAG → ElevenLabs TTS → Audio Output`. |
| `GET` | `/api/voice/health` | Service health status check for MongoDB, FAISS, Groq, ElevenLabs, and Cohere. |

---

## 🛠️ Verification & Testing

To run the automated system test suite verifying database connections, FAISS indexing, extraction utilities, chunking, and service health:

```bash
npm test
```

Expected output:
```text
✔ MongoDB connection active
✔ FAISS index loaded with active vectors
✔ Document extraction & text sanitization operational
✔ Chunking utility producing valid overlapping chunks
✔ Vector embedding dimension verified (1024D)
✔ All 9 smoke tests passed successfully!
```
