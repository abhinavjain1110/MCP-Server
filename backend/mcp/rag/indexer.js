// import fs from 'fs/promises';
// import path from 'path';
// import { glob } from 'glob';
// import { embedText } from './embedder.js';
// import { config } from '../config.js';
// import { logger } from '../utils/logger.js';
// import Database from 'better-sqlite3';

// let db = null;

// /**
//  * Initialize vector database
//  */
// function initDB() {
//   if (!db) {
//     const dbPath = config.rag.vectorDbPath;
//     // Ensure directory exists
//     const dbDir = path.dirname(dbPath);
//     fs.mkdir(dbDir, { recursive: true }).catch(() => {});
    
//     db = new Database(dbPath);
//     db.exec(`
//       CREATE TABLE IF NOT EXISTS embeddings (
//         id INTEGER PRIMARY KEY AUTOINCREMENT,
//         file_path TEXT NOT NULL,
//         content TEXT NOT NULL,
//         start_line INTEGER,
//         end_line INTEGER,
//         embedding BLOB,
//         metadata TEXT
//       );
//       CREATE INDEX IF NOT EXISTS idx_file_path ON embeddings(file_path);
//     `);
//   }
//   return db;
// }

// /**
//  * Chunk text into smaller pieces for indexing
//  */
// function chunkText(text, maxChunkSize = 500) {
//   const chunks = [];
//   const lines = text.split('\n');
//   let currentChunk = [];
//   let currentSize = 0;
  
//   for (let i = 0; i < lines.length; i++) {
//     const line = lines[i];
//     const lineSize = line.length;
    
//     if (currentSize + lineSize > maxChunkSize && currentChunk.length > 0) {
//       chunks.push({
//         text: currentChunk.join('\n'),
//         startLine: i - currentChunk.length + 1,
//         endLine: i
//       });
//       currentChunk = [line];
//       currentSize = lineSize;
//     } else {
//       currentChunk.push(line);
//       currentSize += lineSize;
//     }
//   }
  
//   if (currentChunk.length > 0) {
//     chunks.push({
//       text: currentChunk.join('\n'),
//       startLine: lines.length - currentChunk.length + 1,
//       endLine: lines.length
//     });
//   }
  
//   return chunks;
// }

// /**
//  * Index a single file
//  */
// async function indexFile(filePath) {
//   try {
//     const content = await fs.readFile(filePath, 'utf-8');
//     const chunks = chunkText(content);
//     const db = initDB();
    
//     // Remove existing entries for this file
//     db.prepare('DELETE FROM embeddings WHERE file_path = ?').run(filePath);
    
//     // Index each chunk
//     for (const chunk of chunks) {
//       const embedding = await embedText(chunk.text);
//       const embeddingBlob = Buffer.from(JSON.stringify(embedding));
      
//       db.prepare(`
//         INSERT INTO embeddings (file_path, content, start_line, end_line, embedding, metadata)
//         VALUES (?, ?, ?, ?, ?, ?)
//       `).run(
//         filePath,
//         chunk.text,
//         chunk.startLine,
//         chunk.endLine,
//         embeddingBlob,
//         JSON.stringify({ type: path.extname(filePath) })
//       );
//     }
    
//     logger.info(`Indexed ${chunks.length} chunks from ${filePath}`);
//     return chunks.length;
//   } catch (error) {
//     logger.error(`Error indexing ${filePath}:`, error);
//     return 0;
//   }
// }

// /**
//  * Index entire repository
//  */
// export async function indexRepository(repoPath = config.repo.path) {
//   logger.info(`Starting repository indexing: ${repoPath}`);
//   const db = initDB();
  
//   // Clear existing index
//   db.prepare('DELETE FROM embeddings').run();
  
//   const patterns = config.repo.indexPaths;
//   const files = [];
  
//   for (const pattern of patterns) {
//     const matches = await glob(pattern, {
//       cwd: repoPath,
//       absolute: true,
//       ignore: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**']
//     });
//     files.push(...matches);
//   }
  
//   logger.info(`Found ${files.length} files to index`);
  
//   let totalChunks = 0;
//   for (const file of files) {
//     totalChunks += await indexFile(file);
//   }
  
//   logger.info(`Indexing complete: ${totalChunks} chunks indexed`);
//   return { files: files.length, chunks: totalChunks };
// }

// /**
//  * Get index statistics
//  */
// export function getIndexStats() {
//   const db = initDB();
//   const stats = db.prepare(`
//     SELECT 
//       COUNT(*) as total_chunks,
//       COUNT(DISTINCT file_path) as total_files
//     FROM embeddings
//   `).get();
  
//   return stats;
// }

import fs from 'fs/promises';
import path from 'path';
import { glob } from 'glob';
import crypto from 'crypto';
import { embedText } from './embedder.js';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { fileURLToPath } from 'url';

let db = null;

/**
 * Initialize vector database
 */
async function initDB() {
  if (!db) {
    const dbPath = config.rag.vectorDbPath;
    const dbDir = path.dirname(dbPath);
    await fs.mkdir(dbDir, { recursive: true }).catch(() => {});

    db = await open({
      filename: dbPath,
      driver: sqlite3.Database
    });

    await db.exec(`
      CREATE TABLE IF NOT EXISTS embeddings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_path TEXT NOT NULL,
        content TEXT NOT NULL,
        start_line INTEGER,
        end_line INTEGER,
        embedding BLOB,
        metadata TEXT,
        hash TEXT
      );
    `);

    await db.exec(`CREATE INDEX IF NOT EXISTS idx_file_path ON embeddings(file_path);`);
  }
  return db;
}

/**
 * Generate a hash of file content (used to skip unchanged files)
 */
async function hashFile(filePath) {
  const content = await fs.readFile(filePath, 'utf-8');
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Chunk text into smaller pieces for indexing
 */
function chunkText(text, maxChunkSize = 500) {
  const chunks = [];
  const lines = text.split('\n');
  let currentChunk = [];
  let currentSize = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineSize = line.length;

    if (currentSize + lineSize > maxChunkSize && currentChunk.length > 0) {
      chunks.push({
        text: currentChunk.join('\n'),
        startLine: i - currentChunk.length + 1,
        endLine: i
      });
      currentChunk = [line];
      currentSize = lineSize;
    } else {
      currentChunk.push(line);
      currentSize += lineSize;
    }
  }

  if (currentChunk.length > 0) {
    chunks.push({
      text: currentChunk.join('\n'),
      startLine: lines.length - currentChunk.length + 1,
      endLine: lines.length
    });
  }

  return chunks;
}

/**
 * Index a single file
 */
async function indexFile(filePath, hash) {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    const chunks = chunkText(content);
    const db = await initDB();

    await db.run('DELETE FROM embeddings WHERE file_path = ?', filePath);

    const insertStmt = await db.prepare(`
      INSERT INTO embeddings (file_path, content, start_line, end_line, embedding, metadata, hash)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const chunk of chunks) {
      const embedding = await embedText(chunk.text);
      const embeddingBlob = Buffer.from(JSON.stringify(embedding));

      await insertStmt.run(
        filePath,
        chunk.text,
        chunk.startLine,
        chunk.endLine,
        embeddingBlob,
        JSON.stringify({ type: path.extname(filePath) }),
        hash
      );
    }

    await insertStmt.finalize();

    logger.info(`Indexed ${chunks.length} chunks from ${filePath}`);
    return chunks.length;
  } catch (error) {
    logger.error(`Error indexing ${filePath}:`, error);
    return 0;
  }
}

/**
 * Index entire repository
 */
export async function indexRepository(repoPath = config.repo.path) {
  logger.info(`Starting repository indexing: ${repoPath}`);
  const db = await initDB();

  const patterns = config.repo.indexPaths;
  const files = [];

  for (const pattern of patterns) {
    const matches = await glob(pattern, {
      cwd: repoPath,
      absolute: true,
      ignore: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/build/**']
    });
    files.push(...matches);
  }

  logger.info(`Found ${files.length} files to index`);

  let totalChunks = 0;
  let skipped = 0;

  for (const [i, file] of files.entries()) {
    const fileHash = await hashFile(file);
    const existing = await db.get('SELECT hash FROM embeddings WHERE file_path = ? LIMIT 1', file);

    if (existing && existing.hash === fileHash) {
      logger.info(`⏩ Skipping unchanged file: ${path.basename(file)} (${i + 1}/${files.length})`);
      skipped++;
      continue;
    }

    logger.info(`⚙️ Indexing file (${i + 1}/${files.length}): ${path.basename(file)}`);
    totalChunks += await indexFile(file, fileHash);
  }

  logger.info(`Indexing complete: ${totalChunks} new chunks indexed, ${skipped} files skipped`);
  return { files: files.length, chunks: totalChunks, skipped };
}

/**
 * Get index statistics
 */
export async function getIndexStats() {
  const db = await initDB();
  const stats = await db.get(`
    SELECT 
      COUNT(*) as total_chunks,
      COUNT(DISTINCT file_path) as total_files
    FROM embeddings
  `);
  return stats;
}

/**
 * Auto-run when executed directly (cross-platform safe)
 */
const currentFile = fileURLToPath(import.meta.url);
const executedFile = path.resolve(process.argv[1] || '');

if (currentFile === executedFile || currentFile.endsWith('indexer.js')) {
  console.log('🔧 Indexer script invoked directly');
  console.log('📂 Current working directory:', process.cwd());

  (async () => {
    try {
      const repoPath = config.repo.path;
      console.log(`🚀 Starting RAG indexing for: ${repoPath}`);

      const result = await indexRepository(repoPath);
      console.log(`✅ Indexing finished successfully:`, result);

      const stats = await getIndexStats();
      console.log(`📊 Indexed ${stats.total_files} files, ${stats.total_chunks} total chunks.`);
    } catch (error) {
      console.error(`❌ Indexing failed:`, error);
    } finally {
      //process.exit(0);
    }
  })();
}

