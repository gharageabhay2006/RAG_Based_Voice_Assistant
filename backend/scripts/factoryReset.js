/**
 * RAG Factory Reset Script
 * Completely clears all MongoDB collections, document embeddings,
 * vector stores, and resets FAISS to a fresh empty state.
 */

const fs = require('fs').promises;
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongodbConnection = require('../utils/mongodbConnection');
const mongodbService = require('../services/mongodbService');
const logger = require('../utils/logger');

async function factoryReset() {
  console.log('\n' + '='.repeat(60));
  console.log('🧹 STARTING RAG FACTORY RESET');
  console.log('='.repeat(60) + '\n');

  try {
    // 1. Connect to MongoDB
    console.log('🔌 Connecting to MongoDB...');
    await mongodbConnection.connect();
    const db = mongodbConnection.getDb();
    const dbName = process.env.MONGODB_DB_NAME || 'edi_voice_rag';
    console.log(`✅ Connected to database: ${dbName}`);

    // 2. Clear all MongoDB collections
    const collections = await db.listCollections().toArray();
    console.log(`\n📦 Found ${collections.length} MongoDB collections to clear:`);

    for (const col of collections) {
      const colName = col.name;
      // Skip system collections if any
      if (colName.startsWith('system.')) continue;

      const result = await db.collection(colName).deleteMany({});
      console.log(`  - Cleared collection '${colName}': deleted ${result.deletedCount} documents`);
    }

    // Re-initialize indexes for documents & embeddings collections
    console.log('\n🔧 Re-initializing empty MongoDB indexes...');
    await mongodbService.initializeCollections();
    console.log('✅ MongoDB collections re-indexed & ready for fresh data');

    // 3. Reset FAISS Index File
    const faissPath = process.env.FAISS_INDEX_PATH || path.join(__dirname, '../data/rag.index');
    const dimension = parseInt(process.env.EMBEDDING_DIMENSION) || 1024;
    console.log(`\n📊 Resetting FAISS index file at: ${faissPath}`);

    const emptyIndexData = {
      dimension: dimension,
      vectors: [],
      ids: []
    };

    // Ensure data directory exists
    const dataDir = path.dirname(faissPath);
    await fs.mkdir(dataDir, { recursive: true });

    // Write clean empty index
    await fs.writeFile(faissPath, JSON.stringify(emptyIndexData, null, 2), 'utf-8');
    console.log(`✅ FAISS vector index reset to empty (0 vectors, dimension: ${dimension})`);

    console.log('\n' + '='.repeat(60));
    console.log('✨ FACTORY RESET COMPLETE - FRESH ZERO-DATA STATE');
    console.log('=' + '='.repeat(59) + '\n');

  } catch (error) {
    console.error('\n❌ Factory reset failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await mongodbConnection.close();
    process.exit(0);
  }
}

factoryReset();
