import { diffLines } from 'diff';

/**
 * Format code diff in unified format
 */
export function formatDiff(original, modified) {
  const changes = diffLines(original, modified);
  let output = '';
  let oldLine = 1;
  let newLine = 1;
  
  for (const change of changes) {
    if (change.added) {
      output += `+${change.value}`;
      newLine += change.count || 0;
    } else if (change.removed) {
      output += `-${change.value}`;
      oldLine += change.count || 0;
    } else {
      output += ` ${change.value}`;
      oldLine += change.count || 0;
      newLine += change.count || 0;
    }
  }
  
  return output;
}

/**
 * Generate unified diff header
 */
export function generateDiffHeader(filePath, oldVersion = 'original', newVersion = 'refactored') {
  return `--- ${filePath}\t${oldVersion}\n+++ ${filePath}\t${newVersion}\n@@ -1,1 +1,1 @@\n`;
}




