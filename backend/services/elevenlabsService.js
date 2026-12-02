/**
 * ElevenLabs Service - OPTIMIZED FOR SPEED
 * Handles text-to-speech conversion using ElevenLabs API (Free Tier)
 * 
 * OPTIMIZATIONS:
 * - Reduced timeout
 * - Optimized voice settings
 * - Faster error handling
 */

const axios = require('axios');
const logger = require('../utils/logger');

const isProduction = process.env.NODE_ENV === 'production';

class ElevenLabsService {
  constructor() {
    this.apiKey = process.env.ELEVENLABS_API_KEY;
    if (!this.apiKey) {
      throw new Error('ELEVENLABS_API_KEY is not set in environment variables');
    }

    // Indian voices (Free Tier) - Emotional voices for Marathi, Hindi, English
    // Using most emotional Indian voices available in free tier
    this.modelId = process.env.ELEVENLABS_MODEL_ID || 'eleven_turbo_v2';
    this.baseURL = 'https://api.elevenlabs.io/v1';

    // Language-specific voice mapping (Free Tier - Most Emotional Indian Voices)
    // These are free tier voices that work well with Indian languages
    // Note: You can get available voices via /voices API endpoint
    this.voiceMap = {
      'mr': process.env.ELEVENLABS_VOICE_MARATHI || 'EXAVITQu4vr4xnSDxMaL', // Marathi - Emotional Indian voice
      'hi': process.env.ELEVENLABS_VOICE_HINDI || 'EXAVITQu4vr4xnSDxMaL',     // Hindi - Emotional Indian voice
      'en': process.env.ELEVENLABS_VOICE_ENGLISH || 'EXAVITQu4vr4xnSDxMaL'   // English - Indian accent voice
    };

    // Default voice (fallback)
    this.voiceId = process.env.ELEVENLABS_VOICE_ID || 'EXAVITQu4vr4xnSDxMaL';

    // Create axios instance with optimized defaults
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      timeout: 0, // No timeout - allow long audio generation
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': this.apiKey
      }
    });
  }

  /**
   * Clean text for speech synthesis (strips markdown formatting, tables, special characters)
   * @param {string} text - Raw input text
   * @returns {string} - Cleaned text safe for TTS
   */
  cleanTextForSpeech(text) {
    if (!text || typeof text !== 'string') return '';

    let cleaned = text;

    // 1. Remove Markdown links: [label](url) -> label
    cleaned = cleaned.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

    // 2. Remove raw URLs
    cleaned = cleaned.replace(/https?:\/\/\S+/gi, '');

    // 3. Remove Markdown tables (replace pipes | with space)
    cleaned = cleaned.replace(/\|/g, ' ');

    // 4. Remove Markdown header hashes (#, ##, ###)
    cleaned = cleaned.replace(/^#+\s+/gm, '');

    // 5. Remove bold/italic asterisks, underscores, backticks, tildes
    cleaned = cleaned.replace(/[*_`~]/g, '');

    // 6. Remove bullet markers (- , * , 1. ) at line starts
    cleaned = cleaned.replace(/^[\s\-*]+\s+/gm, '');
    cleaned = cleaned.replace(/^\d+\.\s+/gm, '');

    // 7. Remove special non-pronounceable symbols
    cleaned = cleaned.replace(/[|\\^@#$%{}<>[\]]/g, ' ');

    // 8. Collapse whitespace and trim
    cleaned = cleaned.replace(/\s+/g, ' ').trim();

    return cleaned;
  }

  /**
   * Get voice ID for language
   * @param {string} language - Language code (mr, hi, en, hinglish)
   * @returns {string} - Voice ID
   */
  _getVoiceForLanguage(language = 'en') {
    return this.voiceMap[language] || this.voiceId;
  }

  /**
   * Convert text to speech - OPTIMIZED with Multilingual Support
   * @param {string} text - Text to convert
   * @param {Object} options - TTS options including language
   * @returns {Promise<Buffer>} - Audio buffer
   */
  async textToSpeech(text, options = {}) {
    try {
      const {
        voiceId = null, // Will be determined by language if not provided
        modelId = this.modelId,
        stability = 0.5,
        similarityBoost = 0.75,
        style = 0.0,
        useSpeakerBoost = true,
        language = 'en'
      } = options;

      // Clean text to remove markdown, tables, and special symbols before synthesis
      const cleanText = this.cleanTextForSpeech(text);

      // Select voice based on language
      const selectedVoiceId = voiceId || this._getVoiceForLanguage(language);

      // CRITICAL: Use multilingual model for Hindi/Marathi/Hinglish
      const useMultilingual = (language === 'hi' || language === 'mr' || language === 'hinglish');
      const ttsModel = useMultilingual ? 'eleven_multilingual_v2' : modelId;

      // Optimize voice settings for emotional Indian voices
      const optimizedSettings = {
        'mr': { stability: 0.65, similarityBoost: 0.85, style: 0.4 }, // More emotional for Marathi
        'hi': { stability: 0.65, similarityBoost: 0.85, style: 0.4 }, // More emotional for Hindi
        'hinglish': { stability: 0.60, similarityBoost: 0.80, style: 0.3 },
        'en': { stability: 0.5, similarityBoost: 0.75, style: 0.2 }  // Natural for English
      };

      const langSettings = optimizedSettings[language] || optimizedSettings['en'];

      logger.info(`[ElevenLabs] 🔊 Generating TTS audio with Multilingual support...`, {
        rawLength: text.length,
        cleanLength: cleanText.length,
        language: language,
        voiceId: selectedVoiceId,
        model: ttsModel,
        isMultilingual: useMultilingual
      });

      const url = `/text-to-speech/${selectedVoiceId}`;
      const ttsStart = Date.now();

      // Optimized request data (minimal payload, clean text)
      const requestData = {
        text: cleanText.substring(0, 2000),
        model_id: ttsModel,
        voice_settings: {
          stability: langSettings.stability,
          similarity_boost: langSettings.similarityBoost,
          style: langSettings.style,
          use_speaker_boost: useSpeakerBoost
        }
      };

      // Add language_code parameter for ElevenLabs multilingual model
      if (useMultilingual) {
        const langCodeMap = {
          'mr': 'mr',
          'hi': 'hi',
          'hinglish': 'hi',
          'en': 'en'
        };
        requestData.language_code = langCodeMap[language] || 'en';
      }

      const response = await this.axiosInstance.post(url, requestData, {
        responseType: 'arraybuffer'
      });

      const ttsTime = Date.now() - ttsStart;
      const audioBuffer = Buffer.from(response.data);

      logger.info(`[ElevenLabs] ✅ TTS audio generated successfully`, {
        audioSize: audioBuffer.length,
        audioSizeKB: (audioBuffer.length / 1024).toFixed(2),
        generationTime: `${ttsTime}ms`,
        language: language,
        voiceId: selectedVoiceId,
        source: 'ElevenLabs API (Free Tier)'
      });

      return audioBuffer;
    } catch (error) {
      logger.error(`ElevenLabs error: ${error.message}`);
      if (error.response) {
        logger.error(`API response: ${JSON.stringify(error.response.data)}`);
      }
      throw new Error(`ElevenLabs TTS failed: ${error.message}`);
    }
  }

  /**
   * Stream text to speech (for real-time) - OPTIMIZED
   * @param {string} text - Text to convert
   * @param {Object} options - TTS options
   * @returns {Promise<ReadableStream>} - Audio stream
   */
  async textToSpeechStream(text, options = {}) {
    try {
      const {
        voiceId = this.voiceId,
        modelId = this.modelId,
        stability = 0.5,
        similarityBoost = 0.75,
        style = 0.0,
        useSpeakerBoost = true
      } = options;

      const url = `/text-to-speech/${voiceId}/stream`;

      const requestData = {
        text: text.substring(0, 5000),
        model_id: modelId,
        voice_settings: {
          stability,
          similarity_boost: similarityBoost,
          style,
          use_speaker_boost: useSpeakerBoost
        }
      };

      const response = await this.axiosInstance.post(url, requestData, {
        responseType: 'stream'
      });

      return response.data;
    } catch (error) {
      logger.error(`ElevenLabs stream error: ${error.message}`);
      throw new Error(`ElevenLabs TTS stream failed: ${error.message}`);
    }
  }

  /**
   * Get available voices
   * @returns {Promise<Array>} - List of available voices
   */
  async getVoices() {
    try {
      const response = await this.axiosInstance.get('/voices');
      return response.data.voices || [];
    } catch (error) {
      logger.error(`Failed to fetch voices: ${error.message}`);
      return [];
    }
  }
}

module.exports = new ElevenLabsService();
