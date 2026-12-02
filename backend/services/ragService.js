/**
 * RAG Service
 * Orchestrates the complete RAG pipeline:
 * 1. Generate query embedding (Cohere)
 * 2. Vector search (FAISS/VectorStore)
 * 3. Retrieve content (MongoDB)
 * 4. Generate response (Groq LLM)
 */

const embeddingService = require('./embeddingService');
const faissService = require('./faissService');
const mongodbService = require('./mongodbService');
const groqLLMService = require('./groqLLMService');
const logger = require('../utils/logger');

class RagService {
    constructor() {
        this.isInitialized = false;
    }

    /**
     * Initialize all RAG components
     */
    async initialize() {
        if (this.isInitialized) return;

        try {
            logger.info('Initializing RAG Service...');

            await mongodbService.connect();
            await faissService.initialize();

            this.isInitialized = true;
            logger.info('✅ RAG Service initialized');
        } catch (error) {
            logger.error(`RAG initialization failed: ${error.message}`);
            throw error;
        }
    }

    /**
     * Search for relevant documents
     * @param {string} query - User query
     * @param {number} limit - Number of results
     */
    async search(query, limit = 3) {
        try {
            if (!this.isInitialized) await this.initialize();

            // 1. Generate query embedding
            const queryEmbedding = await embeddingService.generateQueryEmbedding(query);

            // 2. Vector search
            const searchResults = await faissService.search(queryEmbedding, limit);

            if (searchResults.length === 0) return [];

            // 3. Retrieve full content from MongoDB
            const chunkIds = searchResults.map(r => r.id);
            const chunks = await mongodbService.getEmbeddingsByIds(chunkIds);

            // Merge scores with content
            return chunks.map(chunk => {
                const result = searchResults.find(r => r.id === chunk._id.toString());
                return {
                    ...chunk,
                    score: result ? result.score : 0
                };
            }).sort((a, b) => b.score - a.score);

        } catch (error) {
            logger.error(`RAG search error: ${error.message}`);
            throw error;
        }
    }

    /**
     * Check if query is a conversational greeting or smalltalk
     * @param {string} query - User query
     * @param {string} language - Response language code
     * @returns {Object|null} - Greeting response object or null
     */
    checkConversationalGreeting(query, language = 'en') {
        if (!query || typeof query !== 'string') return null;

        const clean = query.trim().toLowerCase().replace(/[^\w\s\u0900-\u097F]/gi, '');

        // Match common short greetings and chitchat
        const greetingPatterns = [
            /^(hi|hii|hiii|hello|hey|heyy|heya|hola|greetings)$/i,
            /^(good morning|good afternoon|good evening|good day)$/i,
            /^(namaste|namaskar|pranam)$/i,
            /^(नमस्ते|नमस्कार|प्रणाम)$/u,
            /^(who are you|what is your name|who made you|who created you)$/i,
            /^(आप कौन हैं|तुम्हारा नाम क्या है)$/u,
            /^(तुम्ही कोण आहात|तुमचे नाव काय आहे)$/u,
            /^(how are you|how are u|kaise ho|kase aahat)$/i,
            /^(कसे आहात|कैसे हो)$/u,
            /^(thanks|thank you|dhanyawad|aabhar|शुक्रिया|धन्यवाद)$/i
        ];

        const isGreeting = greetingPatterns.some(pattern => pattern.test(clean));

        if (!isGreeting) return null;

        const responses = {
            'en': {
                greeting: "Hello! Welcome to the VIT Pune AI Assistant. I can help you with details about courses, departments, faculty, hostels, notices, and placements. How can I assist you today?",
                who: "I am the official AI Voice & Chat Assistant for VIT Pune (Vishwakarma Institute of Technology). Feel free to ask me anything about college admissions, courses, departments, hostels, or placements!",
                thanks: "You're very welcome! Let me know if you need anything else about VIT Pune."
            },
            'hi': {
                greeting: "नमस्ते! वीआईटी पुणे एआई सहायक में आपका स्वागत है। मैं आपको पाठ्यक्रम, विभाग, संकाय, हॉस्टल, नोटिस और प्लेसमेंट के बारे में जानकारी दे सकता हूँ। आज मैं आपकी क्या सहायता कर सकता हूँ?",
                who: "मैं वीआईटी पुणे (विश्वकर्मा इंस्टीट्यूट ऑफ टेक्नोलॉजी) का आधिकारिक एआई सहायक हूँ। आप मुझसे कॉलेज प्रवेश, पाठ्यक्रम, हॉस्टल या प्लेसमेंट के बारे में कुछ भी पूछ सकते हैं!",
                thanks: "आपका बहुत-बहुत स्वागत है! यदि आपको वीआईटी पुणे के बारे में कुछ भी पूछना हो, तो बेझिझक बताएं।"
            },
            'mr': {
                greeting: "नमस्कार! व्हीआयटी पुणे एआय असिस्टंटमध्ये आपले स्वागत आहे. मी तुम्हाला अभ्यासक्रम, विभाग, प्राध्यापक, वसतिगृह, सूचना आणि प्लेसमेंटबद्दल माहिती देऊ शकतो. आज मी तुम्हाला कशी मदत करू शकतो?",
                who: "मी व्हीआयटी पुणे (विश्वकर्मा इन्स्टिट्यूट ऑफ टेक्नॉलॉजी) चा अधिकृत एआय व्हॉइस आणि चॅट असिस्टंट आहे. प्रवेश, अभ्यासक्रम, वसतिगृह किंवा प्लेसमेंटबद्दल काहीही विचारा!",
                thanks: "आपले मनापासून स्वागत आहे! व्हीआयटी पुणेबद्दल आणखी काही माहिती हवी असल्यास नक्की सांगा."
            },
            'hinglish': {
                greeting: "Hey there! VIT Pune AI Assistant mein aapka swagat hai. Main aapko courses, departments, faculty, hostels, aur placements ke baare mein info de sakta hoon. Aaj main aapki kya help karoon?",
                who: "Main VIT Pune (Vishwakarma Institute of Technology) ka official AI Voice & Chat Assistant hoon. Aap mujhse college admissions, courses, hostels, ya placements ke baare mein kuch bhi pooch sakte hain!",
                thanks: "Aapka bahut swagat hai! VIT Pune ke baare mein aur kuch janna ho toh zaroor batayein."
            }
        };

        const langPack = responses[language] || responses['en'];

        if (clean.includes('who') || clean.includes('name') || clean.includes('कौन') || clean.includes('कोण')) {
            return { answer: langPack.who, sources: [] };
        }
        if (clean.includes('thank') || clean.includes('dhanya') || clean.includes('शुक्रिया') || clean.includes('आभार')) {
            return { answer: langPack.thanks, sources: [] };
        }
        return { answer: langPack.greeting, sources: [] };
    }

    /**
     * Generate RAG response with document prioritization and persona selection
     * @param {string} query - User query
     * @param {string} language - Language code (en/hi/mr/hinglish)
     * @param {string} persona - Persona style (friendly, funny, roast, helpful)
     */
    async generateResponse(query, language = 'en', persona = 'friendly') {
        try {
            if (!this.isInitialized) await this.initialize();

            logger.info(`Processing RAG query: "${query}" (${language}, persona: ${persona})`);

            // Check for conversational greeting or smalltalk first
            const greetingResponse = this.checkConversationalGreeting(query, language);
            if (greetingResponse) {
                logger.info(`✅ Returned conversational greeting response for query: "${query}"`);
                return greetingResponse;
            }

            // 0. Translate to English if needed (for better retrieval)
            let searchQuery = query;
            if (language !== 'en') {
                searchQuery = await groqLLMService.translateToEnglish(query, language);
                logger.info(`Using translated query for search: "${searchQuery}"`);
            }

            // 1. Search relevant chunks (increased limit to get more results)
            let allChunks = await this.search(searchQuery, 10);

            // 2. Prioritize uploaded documents
            const uploadedDocs = allChunks.filter(c => c.category === 'uploaded_document');
            const otherDocs = allChunks.filter(c => c.category !== 'uploaded_document');

            // Use uploaded documents first if available and have good scores
            let relevantChunks = [];
            let sources = [];
            let context = [];

            if (uploadedDocs.length > 0 && uploadedDocs[0].score >= 0.10) {
                // Prioritize uploaded documents
                relevantChunks = uploadedDocs.slice(0, 3);
                logger.info(`✅ Using ${relevantChunks.length} uploaded document chunks (scores: ${relevantChunks.map(c => c.score.toFixed(3)).join(', ')})`);
            } else if (otherDocs.length > 0) {
                // Fall back to other data
                relevantChunks = otherDocs.slice(0, 3);
                logger.info(`ℹ️ Using ${relevantChunks.length} existing data chunks (scores: ${relevantChunks.map(c => c.score.toFixed(3)).join(', ')})`);
            }

            // 3. Check if we need web search fallback
            const isLowConfidence = relevantChunks.length === 0 || relevantChunks[0].score < 0.10;

            if (isLowConfidence) {
                logger.info('⚠️ Low confidence in local data. Attempting Web Search fallback...');

                const webSearchService = require('./webSearchService');
                const webResults = await webSearchService.search(query);

                if (webResults.length > 0) {
                    logger.info(`✅ Found ${webResults.length} web results`);

                    // Add web results to context
                    webResults.forEach(r => {
                        context.push(`[WEB SOURCE: ${r.title}] ${r.content}`);
                        sources.push({
                            title: r.title,
                            category: 'web_search',
                            score: 1.0,
                            url: r.url
                        });
                    });
                }
            }

            // Add local chunks to context
            relevantChunks.forEach(c => {
                context.push(c.chunk);
                sources.push({
                    title: c.title,
                    category: c.category,
                    score: c.score
                });
            });

            if (context.length === 0) {
                const emptyMsgMap = {
                    'hi': 'मुझे मेरे वर्तमान आधिकारिक रिकॉर्ड में यह जानकारी नहीं मिली।',
                    'mr': 'माझ्या सध्याच्या अधिकृत नोंदींमध्ये याबद्दल माहिती उपलब्ध नाही.',
                    'hinglish': 'Mujhe mere current official records mein yeh information nahi mili.',
                    'en': 'I do not have this information in my current official records.'
                };
                return {
                    answer: emptyMsgMap[language] || emptyMsgMap['en'],
                    sources: []
                };
            }

            // 4. Generate LLM response with selected persona
            const answer = await groqLLMService.generateRAGResponse(query, context, language, persona);

            return {
                answer,
                sources
            };

        } catch (error) {
            logger.error(`RAG response generation error: ${error.message}`);
            throw error;
        }
    }
}

module.exports = new RagService();
