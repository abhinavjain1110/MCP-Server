import OpenAI from 'openai';
import axios from 'axios';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

let openaiClient = null;

/**
 * Initialize AI client based on configuration
 */
function initAIClient() {
  if (config.ai.provider === 'openai' && config.ai.openai.apiKey) {
    openaiClient = new OpenAI({
      apiKey: config.ai.openai.apiKey
    });
    return 'openai';
  } else if (config.ai.provider === 'ollama') {
    return 'ollama';
  }
  return null;
}

/**
 * Call AI model with prompt
 */
export async function callAI(prompt, options = {}) {
  const provider = initAIClient();
  
  if (!provider) {
    // Fallback: return a helpful message
    logger.warn('No AI provider configured. Set OPENAI_API_KEY or configure Ollama.');
    return `**AI Analysis Unavailable**

To enable AI-powered features, please configure one of the following:

1. **OpenAI**: Set \`OPENAI_API_KEY\` in your .env file
2. **Ollama**: Set \`AI_PROVIDER=ollama\` and ensure Ollama is running locally

For now, here's a basic analysis of your request:

\`\`\`
${prompt.substring(0, 500)}...
\`\`\`

**Note**: This is a placeholder response. Configure an AI provider for full functionality.`;
  }
  
  try {
    if (provider === 'openai') {
      return await callOpenAI(prompt, options);
    } else if (provider === 'ollama') {
      return await callOllama(prompt, options);
    }
  } catch (error) {
    logger.error('AI call failed:', error);
    throw new Error(`AI request failed: ${error.message}`);
  }
}

/**
 * Call OpenAI API
 */
async function callOpenAI(prompt, options) {
  const model = options.model || config.ai.openai.model;
  
  const response = await openaiClient.chat.completions.create({
    model,
    messages: [
      {
        role: 'system',
        content: options.systemPrompt || 'You are a helpful code analysis assistant. Provide clear, structured responses in markdown format.'
      },
      {
        role: 'user',
        content: prompt
      }
    ],
    temperature: options.temperature || 0.7,
    max_tokens: options.maxTokens || 2000
  });
  
  return response.choices[0].message.content;
}

/**
 * Call Ollama API (using chat endpoint for better compatibility)
 */
async function callOllama(prompt, options) {
  const model = options.model || config.ai.ollama.model || 'qwen2.5-coder:7b';
  const baseUrl = config.ai.ollama.baseUrl || 'http://localhost:11434';
  
  const messages = [];
  
  if (options.systemPrompt) {
    messages.push({
      role: 'system',
      content: options.systemPrompt
    });
  }
  
  messages.push({
    role: 'user',
    content: prompt
  });
  
  try {
    // Try chat endpoint first (newer Ollama versions)
    const response = await axios.post(`${baseUrl}/api/chat`, {
      model,
      messages,
      stream: false,
      options: {
        temperature: options.temperature || 0.3,
        num_predict: options.maxTokens || 2000
      }
    }, {
      timeout: 120000 // 2 minute timeout for code models
    });
    
    return response.data.message?.content || response.data.response || '';
  } catch (chatError) {
    // Fallback to generate endpoint for older Ollama versions
    logger.warn('Chat endpoint failed, trying generate endpoint:', chatError.message);
    const fullPrompt = options.systemPrompt 
      ? `${options.systemPrompt}\n\n${prompt}`
      : prompt;
    
    const response = await axios.post(`${baseUrl}/api/generate`, {
      model,
      prompt: fullPrompt,
      stream: false,
      options: {
        temperature: options.temperature || 0.3,
        num_predict: options.maxTokens || 2000
      }
    }, {
      timeout: 120000
    });
    
    return response.data.response || '';
  }
}




