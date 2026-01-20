import nodegit from 'nodegit';
import { logger } from '../utils/logger.js';
import { callAI } from '../utils/ai.js';
import path from 'path';

/**
 * Get Git history and summarize changes
 */
export async function gitHistory(query = null, repoPath = null) {
  try {
    const repo = await nodegit.Repository.open(repoPath || process.cwd());
    const head = await repo.getHeadCommit();
    
    // Get commit history
    const walker = nodegit.Revwalk.create(repo);
    walker.push(head.id());
    walker.sorting(nodegit.Revwalk.SORT.TIME);
    
    const commits = [];
    let count = 0;
    const maxCommits = query ? 50 : 20; // More commits if searching
    
    for await (const commitId of walker) {
      if (count >= maxCommits) break;
      
      const commit = await repo.getCommit(commitId);
      const message = commit.message();
      
      // Filter by query if provided
      if (query && !message.toLowerCase().includes(query.toLowerCase())) {
        continue;
      }
      
      const author = commit.author();
      const diff = await commit.getDiff();
      const stats = await commit.getDiffStats();
      
      const filesChanged = [];
      for (let i = 0; i < diff.length; i++) {
        const patches = await diff[i].patches();
        for (const patch of patches) {
          filesChanged.push({
            path: patch.newFile().path(),
            additions: patch.lineStats().totalAdditions(),
            deletions: patch.lineStats().totalDeletions()
          });
        }
      }
      
      commits.push({
        hash: commit.id().tostrS().substring(0, 7),
        fullHash: commit.id().tostrS(),
        message,
        author: {
          name: author.name(),
          email: author.email()
        },
        date: commit.date(),
        filesChanged: filesChanged.length,
        stats: {
          insertions: stats.insertions(),
          deletions: stats.deletions(),
          files: stats.filesChanged()
        },
        files: filesChanged.slice(0, 10) // Limit file list
      });
      
      count++;
    }
    
    // Generate AI summary if query provided
    let summary = null;
    if (query && commits.length > 0) {
      const commitSummary = commits.slice(0, 10).map(c => 
        `- ${c.hash}: ${c.message.substring(0, 100)} (${c.stats.insertions}+/${c.stats.deletions}-)`
      ).join('\n');
      
      const prompt = `Summarize these Git commits related to "${query}":

${commitSummary}

Provide:
1. Main themes and patterns
2. Key changes and their impact
3. Notable files or areas modified
4. Timeline insights

Format in clear markdown.`;

      try {
        summary = await callAI(prompt);
      } catch (error) {
        logger.warn('AI summary generation failed:', error);
      }
    }
    
    // Generate human-readable explanation
    let explanation = `Git history retrieved:

**Repository:** ${repo.workdir()}
**Current HEAD:** ${head.id().tostrS().substring(0, 7)}
**Total commits found:** ${commits.length}
${query ? `**Query:** "${query}"` : ''}`;

    if (commits.length > 0) {
      explanation += `\n\n**Recent commits:**\n${commits.slice(0, 10).map(c => `- ${c.hash}: ${c.message.substring(0, 80)} (${c.stats.insertions}+/${c.stats.deletions}-)`).join('\n')}`;
    }
    
    if (summary) {
      explanation += `\n\n**AI Summary:**\n${summary}`;
    }
    
    return {
      success: true,
      tool: 'gitHistory',
      explanation,
      query: query || 'all',
      totalCommits: commits.length,
      commits,
      summary,
      repository: {
        path: repo.workdir(),
        head: head.id().tostrS().substring(0, 7)
      }
    };
  } catch (error) {
    logger.error('Error getting git history:', error);
    
    // Return error response if git is not available
    return {
      success: false,
      tool: 'gitHistory',
      explanation: `Git repository not found or error: ${error.message}. Make sure you are in a Git repository or provide a valid repo path.`,
      message: `Failed to get git history: ${error.message || 'Unknown error'}`,
      query: query || 'all',
      totalCommits: 0,
      commits: [],
      error: error.message || 'Unknown error',
      note: 'Make sure you are in a Git repository or provide a valid repo path'
    };
  }
}




