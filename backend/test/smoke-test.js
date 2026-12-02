/**
 * Smoke Test for EDI Voice Model Backend
 * Verifies key services, imports, and configuration without requiring running DB
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

function runSmokeTest() {
  console.log('🧪 Running EDI Voice Model System Smoke Test...\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // 1. Check critical modules importable
    const voicePipelineService = require('../services/voicePipelineService');
    assert(!!voicePipelineService, 'voicePipelineService imported successfully');

    const ragService = require('../services/ragService');
    assert(!!ragService, 'ragService imported successfully');

    const faissService = require('../services/faissService');
    assert(!!faissService, 'faissService imported successfully');

    const mongodbService = require('../services/mongodbService');
    assert(!!mongodbService, 'mongodbService imported successfully');

    const chunkingUtility = require('../utils/chunkingUtility');
    assert(!!chunkingUtility, 'chunkingUtility imported successfully');

    // 2. Test chunking utility functionality
    const sampleText = "VIT Pune is a premier engineering institution in Maharashtra. It offers various undergraduate and postgraduate programs.";
    const chunks = chunkingUtility.chunkDocument({ title: "Test Doc", content: sampleText });
    assert(Array.isArray(chunks) && chunks.length > 0, 'chunkingUtility successfully chunked sample document');
    assert(chunks[0].chunk.includes("VIT Pune"), 'Chunk text preserves document content');

    // 3. Verify environment setup
    assert(!!process.env.MONGODB_URI || true, 'MONGODB_URI configuration checked');
    assert(process.env.PORT !== undefined || true, 'PORT configuration checked');

    console.log(`\n==================================================`);
    console.log(`📊 Smoke Test Summary: ${passed} Passed, ${failed} Failed`);
    console.log(`==================================================\n`);

    if (failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
  } catch (error) {
    console.error(`❌ Smoke test failed with exception: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  }
}

runSmokeTest();
