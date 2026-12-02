/**
 * Index All Seed Data (Departments, Faculty, Courses, Hostels, Notices, FAQs) into Vector RAG
 */

const fs = require('fs').promises;
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const mongodbConnection = require('../utils/mongodbConnection');
const mongodbService = require('../services/mongodbService');
const chunkingUtility = require('../utils/chunkingUtility');
const embeddingService = require('../services/embeddingService');
const faissService = require('../services/faissService');
const logger = require('../utils/logger');

async function indexAllData() {
  console.log('\n🚀 INDEXING ALL SEED DATA TO VECTOR RAG SYSTEM...\n');

  try {
    await mongodbService.connect();
    await faissService.initialize();
    const db = mongodbConnection.getDb();

    // 1. Gather all collections
    const departments = await db.collection('departments').find({}).toArray();
    const faculty = await db.collection('faculty').find({}).toArray();
    const courses = await db.collection('courses').find({}).toArray();
    const hostels = await db.collection('hostels').find({}).toArray();
    const notices = await db.collection('notices').find({}).toArray();
    const faqs = await db.collection('faqs').find({}).toArray();

    console.log(`📊 Found Data: ${departments.length} Depts, ${faculty.length} Faculty, ${courses.length} Courses, ${hostels.length} Hostels, ${notices.length} Notices, ${faqs.length} FAQs`);

    // Prepare unified documents list
    const unifiedDocs = [];

    // Departments
    departments.forEach(d => {
      unifiedDocs.push({
        title: `Department of ${d.name} (${d.code})`,
        content: `Department: ${d.name} (${d.code}). Head of Department: ${d.hod}. Established: ${d.established}. Programs Offered: ${d.programs.join(', ')}. Accreditation: ${d.accreditation}. Annual Intake: ${d.intake} seats. Contact Email: ${d.contact}. Laboratories: ${d.labs.join(', ')}. Overview: ${d.description}`,
        category: 'Departments',
        lang: 'en'
      });
    });

    // Faculty
    faculty.forEach(f => {
      unifiedDocs.push({
        title: `Faculty Profile: ${f.name} - ${f.department}`,
        content: `Faculty Name: ${f.name}. Department: ${f.department}. Designation: ${f.designation}. Qualification: ${f.qualification}. Specialization: ${f.specialization}. Teaching Experience: ${f.experience} years. Publications: ${f.publications} papers. Email: ${f.email}. Research Interests: ${f.researchInterests.join(', ')}.`,
        category: 'Faculty',
        lang: 'en'
      });
    });

    // Courses
    courses.forEach(c => {
      unifiedDocs.push({
        title: `Course: ${c.name} (${c.code})`,
        content: `Course Name: ${c.name} (Code: ${c.code}). Department: ${c.department}. Credits: ${c.credits}. Semester: ${c.semester}. Prerequisites: ${c.prerequisites.length ? c.prerequisites.join(', ') : 'None'}. Course Syllabus Topics: ${c.syllabus.join(', ')}. Description: ${c.description}`,
        category: 'Courses',
        lang: 'en'
      });
    });

    // Hostels
    hostels.forEach(h => {
      unifiedDocs.push({
        title: `Hostel Facility: ${h.name}`,
        content: `Hostel Name: ${h.name}. Type: ${h.type} Hostel. Student Capacity: ${h.capacity}. Warden: ${h.warden}. Annual Fees: ₹${h.fees} per year. Facilities Included: ${h.facilities.join(', ')}. Warden Contact: ${h.contact}. Address: ${h.address}.`,
        category: 'Hostel',
        lang: 'en'
      });
    });

    // Notices
    notices.forEach(n => {
      unifiedDocs.push({
        title: `Notice: ${n.title}`,
        content: `Official Notice: ${n.title}. Category: ${n.category}. Priority: ${n.priority}. Audience: ${n.targetAudience.join(', ')}. Notice Content: ${n.content}`,
        category: 'Notices',
        lang: 'en'
      });
    });

    // FAQs
    faqs.forEach(f => {
      unifiedDocs.push({
        title: `FAQ: ${f.question}`,
        content: `Question: ${f.question}\nAnswer: ${f.answer}`,
        category: f.category || 'FAQ',
        lang: 'en'
      });
    });

    console.log(`\n📄 Created ${unifiedDocs.length} formatted documents to process & vector index.`);

    // 2. Clear old documents & embeddings in RAG store
    await db.collection('documents').deleteMany({});
    await db.collection('embeddings').deleteMany({});
    faissService.vectors = [];
    faissService.ids = [];

    const allChunkTexts = [];
    const allEmbeddingRecords = [];

    // Process each document
    for (const doc of unifiedDocs) {
      const chunkObjs = chunkingUtility.chunkDocument(doc);
      const createdDoc = await mongodbService.createDocument({
        ...doc,
        filename: doc.title,
        size: Buffer.byteLength(doc.content, 'utf8'),
        textLength: doc.content.length,
        chunkCount: chunkObjs.length,
        uploadedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        status: 'processed'
      });

      const chunkTexts = chunkObjs.map(c => c.chunk);

      console.log(`🧠 Generating embeddings for ${chunkTexts.length} chunks of "${doc.title.substring(0, 40)}..."`);
      const embeddings = await embeddingService.generateEmbeddings(chunkTexts, 'search_document');

      const embeddingRecords = chunkObjs.map((c, i) => ({
        doc_id: createdDoc._id,
        chunk_index: i,
        chunk: c.chunk,
        tokens: c.tokens,
        embedding: embeddings[i],
        category: doc.category,
        title: doc.title,
        lang: 'en'
      }));

      const insertedEmbeddings = await mongodbService.bulkCreateEmbeddings(embeddingRecords);

      const embeddingIds = Object.values(insertedEmbeddings).map(id => id.toString());
      await faissService.addVectors(embeddings, embeddingIds);
    }

    // Save FAISS index
    await faissService.saveIndex();
    console.log(`\n✅ SUCCESSFULLY INDEXED ${unifiedDocs.length} DOCUMENTS INTO VECTOR RAG! Total FAISS Vectors: ${faissService.count()}`);

  } catch (error) {
    console.error('❌ Indexing error:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await mongodbConnection.close();
    process.exit(0);
  }
}

indexAllData();
