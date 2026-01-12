/**
 * Parse error traceback and extract file paths, line numbers, and error messages
 */
export function parseTraceback(traceback) {
  const lines = traceback.split('\n');
  const stack = [];
  
  // Common patterns for different languages
  const patterns = {
    js: /at\s+(.+?)\s+\((.+?):(\d+):(\d+)\)/,
    js2: /at\s+(.+?):(\d+):(\d+)/,
    py: /File\s+"(.+?)",\s+line\s+(\d+)/,
    generic: /(.+?):(\d+):(\d+)/
  };
  
  for (const line of lines) {
    for (const [lang, pattern] of Object.entries(patterns)) {
      const match = line.match(pattern);
      if (match) {
        if (lang === 'js') {
          stack.push({
            function: match[1],
            file: match[2],
            line: parseInt(match[3]),
            column: parseInt(match[4]),
            raw: line
          });
        } else if (lang === 'js2') {
          stack.push({
            function: match[1],
            file: match[1],
            line: parseInt(match[2]),
            column: parseInt(match[3]),
            raw: line
          });
        } else if (lang === 'py') {
          stack.push({
            file: match[1],
            line: parseInt(match[2]),
            raw: line
          });
        } else {
          stack.push({
            file: match[1],
            line: parseInt(match[2]),
            column: parseInt(match[3]),
            raw: line
          });
        }
        break;
      }
    }
  }
  
  // Extract error message (usually first line)
  const errorMessage = lines[0]?.trim() || traceback.split('\n')[0];
  
  return {
    error: errorMessage,
    stack,
    raw: traceback
  };
}



