// import { HfInference } from '@huggingface/inference';
// import { config } from '../config.js';
// import { logger } from '../utils/logger.js';

// let hf = null;

// /**
//  * Initialize Hugging Face inference client
//  */
// export function initEmbedder() {
//   if (!hf) {
//     const apiKey = process.env.HUGGINGFACE_API_KEY || '';
//     hf = new HfInference(apiKey || undefined);
//   }
//   return hf;
// }

// /**
//  * Generate embeddings for text
//  */
// export async function embedText(text) {
//   try {
//     const client = initEmbedder();
    
//     // Use sentence-transformers model via Hugging Face Inference API
//     const response = await client.featureExtraction({
//       model: config.rag.embeddingModel,
//       inputs: text
//     });
    
//     // Handle both single and batch responses
//     if (Array.isArray(response) && response[0]) {
//       return Array.isArray(response[0]) ? response[0] : response;
//     }
    
//     return response;
//   } catch (error) {
//     logger.error('Embedding error:', error);
    
//     // Fallback: return a simple hash-based embedding (not ideal but works)
//     return generateFallbackEmbedding(text);
//   }
// }

// /**
//  * Generate embeddings for multiple texts
//  */
// export async function embedTexts(texts) {
//   try {
//     const client = initEmbedder();
//     const response = await client.featureExtraction({
//       model: config.rag.embeddingModel,
//       inputs: texts
//     });
    
//     return Array.isArray(response) ? response : [response];
//   } catch (error) {
//     logger.error('Batch embedding error:', error);
//     return texts.map(text => generateFallbackEmbedding(text));
//   }
// }

// /**
//  * Fallback embedding generator (simple hash-based)
//  */
// function generateFallbackEmbedding(text) {
//   const embedding = new Array(384).fill(0);
//   const words = text.toLowerCase().split(/\s+/);
  
//   for (const word of words) {
//     let hash = 0;
//     for (let i = 0; i < word.length; i++) {
//       hash = ((hash << 5) - hash) + word.charCodeAt(i);
//       hash = hash & hash;
//     }
//     const index = Math.abs(hash) % embedding.length;
//     embedding[index] += 0.1;
//   }
  
//   // Normalize
//   const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
//   return embedding.map(val => magnitude > 0 ? val / magnitude : 0);
// }

import { HfInference } from '@huggingface/inference';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

let hf = null;

/**
 * Initialize Hugging Face inference client
 */
export function initEmbedder() {
  if (!hf) {
    const apiKey = process.env.HF_API_KEY || process.env.HUGGINGFACE_API_KEY || '';
    hf = new HfInference(apiKey || undefined);

    // ✅ Fix: Use new Hugging Face Router endpoint
    hf.baseUrl = config.rag.hfBaseUrl || 'https://router.huggingface.co/hf-inference';
  }
  return hf;
}

/**
 * Generate embeddings for text
 */
export async function embedText(text) {
  try {
    const client = initEmbedder();

    // Use sentence-transformers model via Hugging Face Inference API
    const response = await client.featureExtraction({
      model: config.rag.embeddingModel,
      inputs: text
    });

    // Handle both single and batch responses
    if (Array.isArray(response) && response[0]) {
      return Array.isArray(response[0]) ? response[0] : response;
    }

    return response;
  } catch (error) {
    logger.error('Embedding error:', error);

    // Fallback: return a simple hash-based embedding (not ideal but works)
    return generateFallbackEmbedding(text);
  }
}

/**
 * Generate embeddings for multiple texts
 */
export async function embedTexts(texts) {
  try {
    const client = initEmbedder();
    const response = await client.featureExtraction({
      model: config.rag.embeddingModel,
      inputs: texts
    });

    return Array.isArray(response) ? response : [response];
  } catch (error) {
    logger.error('Batch embedding error:', error);
    return texts.map(text => generateFallbackEmbedding(text));
  }
}

/**
 * Fallback embedding generator (simple hash-based)
 */
function generateFallbackEmbedding(text) {
  const embedding = new Array(384).fill(0);
  const words = text.toLowerCase().split(/\s+/);

  for (const word of words) {
    let hash = 0;
    for (let i = 0; i < word.length; i++) {
      hash = ((hash << 5) - hash) + word.charCodeAt(i);
      hash = hash & hash;
    }
    const index = Math.abs(hash) % embedding.length;
    embedding[index] += 0.1;
  }

  // Normalize
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  return embedding.map(val => magnitude > 0 ? val / magnitude : 0);
}



