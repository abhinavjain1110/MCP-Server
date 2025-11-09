// import { embedText } from './embedder.js';
// import { config } from '../config.js';
// import { logger } from '../utils/logger.js';
// import Database from 'better-sqlite3';

// let db = null;

// /**
//  * Initialize database connection
//  */

// function initDB() {
//   if (!db) {
//     db = new Database(config.rag.vectorDbPath);
//   }
//   return db;
// }

// /**
//  * Calculate cosine similarity between two vectors
//  */
// function cosineSimilarity(vecA, vecB) {
//   if (vecA.length !== vecB.length) return 0;
  
//   let dotProduct = 0;
//   let normA = 0;
//   let normB = 0;
  
//   for (let i = 0; i < vecA.length; i++) {
//     dotProduct += vecA[i] * vecB[i];
//     normA += vecA[i] * vecA[i];
//     normB += vecB[i] * vecB[i];
//   }
  
//   const denominator = Math.sqrt(normA) * Math.sqrt(normB);
//   return denominator > 0 ? dotProduct / denominator : 0;
// }

// /**
//  * Retrieve relevant code snippets using RAG
//  */
// export async function retrieveRelevantCode(query, topK = config.rag.topK) {
//   try {
//     const db = initDB();
    
//     // Generate embedding for query
//     const queryEmbedding = await embedText(query);
    
//     // Get all embeddings from database
//     const rows = db.prepare('SELECT * FROM embeddings').all();
    
//     if (rows.length === 0) {
//       logger.warn('No indexed code found. Please run indexRepository first.');
//       return [];
//     }
    
//     // Calculate similarities
//     const similarities = rows.map(row => {
//       const storedEmbedding = JSON.parse(row.embedding.toString());
//       const similarity = cosineSimilarity(queryEmbedding, storedEmbedding);
      
//       return {
//         filePath: row.file_path,
//         content: row.content,
//         startLine: row.start_line,
//         endLine: row.end_line,
//         metadata: JSON.parse(row.metadata || '{}'),
//         similarity
//       };
//     });
    
//     // Sort by similarity and return top K
//     similarities.sort((a, b) => b.similarity - a.similarity);
    
//     return similarities.slice(0, topK).map(item => ({
//       file: item.filePath,
//       code: item.content,
//       lines: { start: item.startLine, end: item.endLine },
//       relevance: item.similarity
//     }));
//   } catch (error) {
//     logger.error('Retrieval error:', error);
//     return [];
//   }
// }

import { embedText } from './embedder.js';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

let db = null;

/**
 * Initialize database connection
 */
async function initDB() {
  if (!db) {
    db = await open({
      filename: config.rag.vectorDbPath,
      driver: sqlite3.Database
    });
  }
  return db;
}

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(vecA, vecB) {
  if (vecA.length !== vecB.length) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator > 0 ? dotProduct / denominator : 0;
}

/**
 * Retrieve relevant code snippets using RAG
 */
export async function retrieveRelevantCode(query, topK = config.rag.topK) {
  try {
    const db = await initDB();

    // Generate embedding for the query
    const queryEmbedding = await embedText(query);

    // Get all embeddings from database
    const rows = await db.all('SELECT * FROM embeddings');

    if (rows.length === 0) {
      logger.warn('No indexed code found. Please run indexRepository first.');
      return [];
    }

    // Calculate similarities
    const similarities = rows.map(row => {
      const storedEmbedding = JSON.parse(row.embedding.toString());
      const similarity = cosineSimilarity(queryEmbedding, storedEmbedding);

      return {
        filePath: row.file_path,
        content: row.content,
        startLine: row.start_line,
        endLine: row.end_line,
        metadata: JSON.parse(row.metadata || '{}'),
        similarity
      };
    });

    // Sort by similarity and return top K
    similarities.sort((a, b) => b.similarity - a.similarity);

    return similarities.slice(0, topK).map(item => ({
      file: item.filePath,
      code: item.content,
      lines: { start: item.startLine, end: item.endLine },
      relevance: item.similarity
    }));
  } catch (error) {
    logger.error('Retrieval error:', error);
    return [];
  }
}
