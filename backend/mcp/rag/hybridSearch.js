import { embedText } from './embedder.js';
import { logger } from '../utils/logger.js';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { config } from '../config.js';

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
 * BM25 scoring for keyword matching
 */
function bm25Score(queryTerms, text, k1 = 1.5, b = 0.75) {
  const textLower = text.toLowerCase();
  const words = textLower.split(/\W+/).filter(w => w.length > 0);
  const docLength = words.length;
  const avgDocLength = 100; // Approximate average
  
  let score = 0;
  const termFreqs = {};
  
  // Count term frequencies
  for (const word of words) {
    termFreqs[word] = (termFreqs[word] || 0) + 1;
  }
  
  // Calculate BM25 for each query term
  for (const term of queryTerms) {
    const termLower = term.toLowerCase();
    const tf = termFreqs[termLower] || 0;
    
    if (tf > 0) {
      const idf = Math.log((1000 + 0.5) / (1 + 0.5)); // Simplified IDF
      const numerator = idf * tf * (k1 + 1);
      const denominator = tf + k1 * (1 - b + b * (docLength / avgDocLength));
      score += numerator / denominator;
    }
  }
  
  return score;
}

/**
 * Hybrid search: combines semantic (embedding) and keyword (BM25) search
 */
export async function hybridSearch(query, topK = config.rag.topK) {
  try {
    const db = await initDB();
    
    // Generate embedding for semantic search
    const queryEmbedding = await embedText(query);
    
    // Tokenize query for keyword search
    const queryTerms = query.toLowerCase().split(/\W+/).filter(t => t.length > 2);
    
    // Get all embeddings from database
    const rows = await db.all('SELECT * FROM embeddings');
    
    if (rows.length === 0) {
      logger.warn('No indexed code found. Please run indexRepository first.');
      return [];
    }
    
    // Calculate hybrid scores
    const results = rows.map(row => {
      // Semantic similarity
      const storedEmbedding = JSON.parse(row.embedding.toString());
      const semanticScore = cosineSimilarity(queryEmbedding, storedEmbedding);
      
      // Keyword BM25 score
      const keywordScore = bm25Score(queryTerms, row.content);
      
      // Normalize scores (0-1 range)
      const normalizedSemantic = (semanticScore + 1) / 2; // Cosine similarity is -1 to 1
      const normalizedKeyword = Math.min(keywordScore / 10, 1); // Cap BM25 at reasonable max
      
      // Weighted combination (70% semantic, 30% keyword)
      const hybridScore = 0.7 * normalizedSemantic + 0.3 * normalizedKeyword;
      
      return {
        filePath: row.file_path,
        content: row.content,
        startLine: row.start_line,
        endLine: row.end_line,
        metadata: JSON.parse(row.metadata || '{}'),
        semanticScore,
        keywordScore,
        hybridScore
      };
    });
    
    // Sort by hybrid score (descending)
    results.sort((a, b) => b.hybridScore - a.hybridScore);
    
    // Filter by similarity threshold (0.42 minimum) to discard low-relevance chunks
    const SIMILARITY_THRESHOLD = 0.42;
    const filtered = results.filter(item => item.hybridScore >= SIMILARITY_THRESHOLD);
    
    // Return top-K with structured format
    return filtered.slice(0, topK).map(item => ({
      file: item.filePath,
      code: item.content,
      lines: { start: item.startLine, end: item.endLine },
      relevance: item.hybridScore,
      semanticScore: item.semanticScore,
      keywordScore: item.keywordScore,
      score: item.hybridScore // Primary score for filtering
    }));
  } catch (error) {
    logger.error('Hybrid search error:', error);
    return [];
  }
}

/**
 * Legacy function for backward compatibility
 */
export async function retrieveRelevantCode(query, topK = config.rag.topK) {
  return hybridSearch(query, topK);
}

