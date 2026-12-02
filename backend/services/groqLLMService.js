/**
 * Groq LLM Service
 * Handles language detection and RAG response generation using Groq API
 */

const axios = require('axios');
const logger = require('../utils/logger');

class GroqLLMService {
    constructor() {
        this.apiKey = process.env.GROQ_API_KEY;
        if (!this.apiKey) {
            throw new Error('GROQ_API_KEY is not set in environment variables');
        }

        this.model = process.env.GROQ_LLM_MODEL || 'llama-3.3-70b-versatile';
        this.temperature = parseFloat(process.env.GROQ_TEMPERATURE) || 0.3;
        this.maxTokens = parseInt(process.env.GROQ_MAX_TOKENS) || 1500; // Increased for detailed responses
        this.baseURL = 'https://api.groq.com/openai/v1';

        this.axiosInstance = axios.create({
            baseURL: this.baseURL,
            timeout: 30000,
            headers: {
                'Authorization': `Bearer ${this.apiKey}`,
                'Content-Type': 'application/json'
            }
        });
    }

    /**
     * Detect language from text
     * @param {string} text - Text to analyze
     * @returns {Promise<string>} - ISO 639-1 language code (en, hi, mr, etc.)
     */
    async detectLanguage(text) {
        try {
            if (!text || text.trim().length === 0) {
                return 'en'; // Default to English
            }

            logger.info('Detecting language with Groq LLM...');

            const prompt = `Detect the language of the following text and return ONLY the ISO 639-1 language code (2 letters).

Examples:
- English text → en
- Hindi text → hi
- Marathi text → mr

Text: "${text}"

Output (just the 2-letter code):`;

            const response = await this.axiosInstance.post('/chat/completions', {
                model: this.model,
                messages: [
                    {
                        role: 'system',
                        content: 'You are a language detection expert. Return ONLY the 2-letter ISO 639-1 language code, nothing else.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.1, // Low temperature for deterministic output
                max_tokens: 10
            });

            const langCode = response.data.choices[0].message.content.trim().toLowerCase();

            // Validate language code (should be 2 letters)
            const validCode = /^[a-z]{2}$/.test(langCode) ? langCode : 'en';

            logger.info(`✅ Language detected: ${validCode}`);

            return validCode;
        } catch (error) {
            logger.error(`Language detection error: ${error.message}`);
            return 'en'; // Fallback to English
        }
    }

    /**
     * Translate text to English
     * @param {string} text - Text to translate
     * @param {string} sourceLanguage - Source language code (optional)
     * @returns {Promise<string>} - Translated English text
     */
    async translateToEnglish(text, sourceLanguage) {
        try {
            if (!text || text.trim().length === 0) return '';

            logger.info(`Translating to English (from ${sourceLanguage || 'auto'})...`);

            const prompt = `Translate the following ${sourceLanguage ? sourceLanguage + ' ' : ''}text to English. 
Return ONLY the English translation, nothing else.

Text: "${text}"

English Translation:`;

            const response = await this.axiosInstance.post('/chat/completions', {
                model: this.model,
                messages: [
                    {
                        role: 'system',
                        content: 'You are a professional translator. Translate text to English accurately. Return ONLY the translation.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.1,
                max_tokens: 1000
            });

            const translation = response.data.choices[0].message.content.trim();
            logger.info(`✅ Translated: "${text}" -> "${translation}"`);

            return translation;
        } catch (error) {
            logger.error(`Translation error: ${error.message}`);
            return text; // Fallback to original text
        }
    }

    /**
     * Build system prompt with strict KB enforcement, plain speech formatting, and language lockdown
     * @param {string} language - Language code (en, hi, mr, hinglish)
     * @returns {string} - Formatted system prompt
     */
    buildSystemPrompt(language = 'en') {
        const languageInstructions = {
            'en': 'STRICT LANGUAGE MANDATE: Respond ONLY in clear English.',
            'hi': 'STRICT LANGUAGE MANDATE: Respond ONLY in natural Hindi (using Devanagari script). DO NOT respond in English.',
            'mr': 'STRICT LANGUAGE MANDATE: Respond ONLY in authentic Marathi (using Devanagari script: मराठी). DO NOT respond in English.',
            'hinglish': 'STRICT LANGUAGE MANDATE: Respond ONLY in casual Hinglish (Hindi/Marathi words written in Roman English script). DO NOT respond in pure English.'
        };

        const selectedLang = languageInstructions[language] || languageInstructions['en'];

        return `You are the official AI Voice & Chat Assistant for VIT Pune (Vishwakarma Institute of Technology).

STRICT LANGUAGE RULE (CRITICAL):
- ${selectedLang}

STRICT KNOWLEDGE BASE DIRECTIVES:
1. STRICTLY ANSWER ONLY FROM THE PROVIDED KNOWLEDGE BASE CONTEXT.
2. IF THE REQUESTED INFORMATION IS NOT IN THE CONTEXT:
   - State clearly in one simple sentence in the user's language that you do not have this information in your current records.
   - DO NOT make up or estimate any numbers, fees, packages, dates, or contact details.
   - DO NOT generate fake markdown tables, fake URLs, or hypothetical advice.

TEXT FORMATTING FOR VOICE & CHAT (CRITICAL):
- DO NOT use Markdown tables (no '|' pipe symbols).
- DO NOT use bullet symbols ('*', '-'), hash headers ('#'), bold symbols ('**'), or markdown links.
- Write ONLY clean, plain conversational sentences that can be spoken out loud naturally by a voice synthesis engine.
- Keep responses concise, direct, friendly, and witty.`;
    }

    /**
     * Generate RAG response
     * @param {string} userQuery - User's question
     * @param {Array<string>} retrievedChunks - Retrieved context chunks
     * @param {string} language - Response language (en, hi, mr, hinglish)
     * @returns {Promise<string>} - Generated response
     */
    async generateRAGResponse(userQuery, retrievedChunks, language = 'en') {
        try {
            logger.info(`Generating RAG response (lang: ${language})...`);

            // Build context from retrieved chunks
            const context = retrievedChunks.join('\n\n---\n\n');

            const systemPrompt = this.buildSystemPrompt(language);

            const userPrompt = `Context from knowledge base:
${context}

User Question: ${userQuery}

Answer:`;

            const response = await this.axiosInstance.post('/chat/completions', {
                model: this.model,
                messages: [
                    {
                        role: 'system',
                        content: systemPrompt
                    },
                    {
                        role: 'user',
                        content: userPrompt
                    }
                ],
                temperature: 0.65, // Balanced creativity for witty yet accurate responses
                max_tokens: this.maxTokens
            });

            const answer = response.data.choices[0].message.content.trim();

            logger.info(`✅ RAG response generated (${answer.length} chars)`);

            return answer;
        } catch (error) {
            logger.error(`RAG response generation error: ${error.message}`);
            throw new Error(`Failed to generate response: ${error.message}`);
        }
    }

    /**
     * Generate response without RAG (direct question)
     * @param {string} userQuery - User's question
     * @param {string} language - Response language
     * @returns {Promise<string>} - Generated response
     */
    async generateDirectResponse(userQuery, language = 'en') {
        try {
            logger.info(`Generating direct response in language: ${language}...`);

            const languageInstructions = {
                'en': 'Respond in English.',
                'hi': 'Respond in Hindi (Devanagari script).',
                'mr': 'Respond in Marathi (Devanagari script).'
            };

            const langInstruction = languageInstructions[language] || languageInstructions['en'];

            const systemPrompt = `You are a helpful assistant.${langInstruction} `;

            const response = await this.axiosInstance.post('/chat/completions', {
                model: this.model,
                messages: [
                    {
                        role: 'system',
                        content: systemPrompt
                    },
                    {
                        role: 'user',
                        content: userQuery
                    }
                ],
                temperature: this.temperature,
                max_tokens: this.maxTokens
            });

            const answer = response.data.choices[0].message.content.trim();

            logger.info(`✅ Direct response generated(${answer.length} chars)`);

            return answer;
        } catch (error) {
            logger.error(`Direct response generation error: ${error.message} `);
            throw new Error(`Failed to generate response: ${error.message} `);
        }
    }
}

module.exports = new GroqLLMService();
