/**
 * NLP-style message parser for DevInsight
 * Determines intent and extracts target information from user messages
 * FIXED: Proper intent classification with distinct bug detection paths
 */

import { sanitizeFilePath } from './sanitizeFilePath';

export function parseUserMessage(message) {
  const lower = message.toLowerCase().trim();
  const originalMessage = message.trim();
  
  // PRIORITY 1: Check for stack trace patterns (traceback-based bug detection)
  const hasStackTrace = /(?:TypeError|ReferenceError|SyntaxError|Error|Exception|Traceback)/i.test(originalMessage) ||
                       /at\s+\S+:\d+:\d+/.test(originalMessage) ||
                       /File\s+"[^"]+",\s+line\s+\d+/.test(originalMessage) ||
                       /stack\s+trace/i.test(originalMessage) ||
                       /\n\s*at\s+/m.test(originalMessage);
  
  if (hasStackTrace) {
    return {
      intent: 'findBug',
      target: null,
      query: originalMessage,
      confidence: 0.95,
      bugDetectionType: 'traceback'
    };
  }
  
  // PRIORITY 2: File-based bug detection ("find bug in <file>", "bug in <file>")
  const fileBasedBugPatterns = [
    /find\s+bug\s+(?:in|at|within)\s+(.+)/i,
    /bug\s+(?:in|at|within)\s+(.+)/i,
    /find\s+(?:the\s+)?(?:error|issue|problem)\s+(?:in|at|within)\s+(.+)/i,
    /(?:error|issue|problem)\s+(?:in|at|within)\s+(.+)/i
  ];
  
  for (const pattern of fileBasedBugPatterns) {
    const match = originalMessage.match(pattern);
    if (match && match[1]) {
      const target = match[1].trim();
      // Extract file path (remove trailing punctuation and common words)
      const filePath = sanitizeFilePath(target);
      return {
        intent: 'findBug',
        target: filePath,
        query: originalMessage,
        confidence: 0.9,
        bugDetectionType: 'static'
      };
    }
  }
  
  // PRIORITY 3: Analyze intent with file path
  const analyzePatterns = [
    /analyze\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i,
    /code\s+analysis\s+(?:of\s+)?(.+)/i,
    /complexity\s+(?:of\s+)?(.+)/i,
    /metrics\s+(?:for|of)\s+(.+)/i
  ];
  
  for (const pattern of analyzePatterns) {
    const match = originalMessage.match(pattern);
    if (match && match[1]) {
      const filePath = sanitizeFilePath(match[1]);
      return {
        intent: 'analyze',
        target: filePath,
        query: originalMessage,
        confidence: 0.9
      };
    }
  }
  
  // PRIORITY 4: Explain intent with file path
  const explainPatterns = [
    /explain\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i,
    /what\s+does\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)\s+do/i,
    /how\s+does\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)\s+work/i,
    /describe\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i,
    /what\s+is\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i
  ];
  
  for (const pattern of explainPatterns) {
    const match = originalMessage.match(pattern);
    if (match && match[1]) {
      const filePath = sanitizeFilePath(match[1]);
      return {
        intent: 'explain',
        target: filePath,
        query: originalMessage,
        confidence: 0.9
      };
    }
  }
  
  // PRIORITY 5: Refactor intent
  const refactorPatterns = [
    /refactor\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i,
    /improve\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i,
    /clean\s+up\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i,
    /optimize\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i
  ];
  
  for (const pattern of refactorPatterns) {
    const match = originalMessage.match(pattern);
    if (match && match[1]) {
      const filePath = sanitizeFilePath(match[1]);
      return {
        intent: 'refactor',
        target: filePath,
        query: originalMessage,
        confidence: 0.9
      };
    }
  }
  
  // PRIORITY 6: Test execution
  if (/run\s+tests/i.test(originalMessage) ||
      /execute\s+tests/i.test(originalMessage) ||
      /test\s+(?:the\s+)?(?:code|project)/i.test(originalMessage) ||
      /npm\s+test/i.test(originalMessage) ||
      /jest/i.test(originalMessage)) {
    return {
      intent: 'runTests',
      target: null,
      query: originalMessage,
      confidence: 0.85
    };
  }
  
  // PRIORITY 7: Git history
  const gitPattern = /(?:git|commit|history|log).*?(?:about|for|related to)\s*(.+)/i;
  const gitMatch = originalMessage.match(gitPattern);
  if (gitMatch && gitMatch[1]) {
    return {
      intent: 'gitHistory',
      target: null,
      query: gitMatch[1].trim(),
      confidence: 0.85
    };
  }
  
  if (/git\s+history/i.test(originalMessage) ||
      /commit\s+history/i.test(originalMessage) ||
      /show\s+commits/i.test(originalMessage) ||
      /git\s+log/i.test(originalMessage)) {
    return {
      intent: 'gitHistory',
      target: null,
      query: null,
      confidence: 0.8
    };
  }
  
  // PRIORITY 8: Try to extract file path from message (fallback for ambiguous requests)
  const filePathPattern = /([\w./-]+\.(?:js|jsx|ts|tsx|py|java|cpp|h|hpp|go|rs|rb|php|swift|kt|scala|clj|sh|yaml|yml|json|md|css|html|xml))\b/i;
  const fileMatch = originalMessage.match(filePathPattern);
  
  if (fileMatch) {
    const filePath = sanitizeFilePath(fileMatch[1]);
    // If message contains "bug", "error", "issue", "problem" -> static bug detection
    if (/bug|error|issue|problem|wrong|broken|fault/i.test(originalMessage)) {
      return {
        intent: 'findBug',
        target: filePath,
        query: originalMessage,
        confidence: 0.7,
        bugDetectionType: 'static'
      };
    }
    // If message contains "analyze", "complexity", "metrics" -> analyze
    if (/analyze|complexity|metrics|quality|performance/i.test(originalMessage)) {
      return {
        intent: 'analyze',
        target: filePath,
        query: originalMessage,
        confidence: 0.7
      };
    }
    // Default to explain if file path found
    return {
      intent: 'explain',
      target: filePath,
      query: originalMessage,
      confidence: 0.6
    };
  }
  
  // Default: general explanation (lowest priority)
  return {
    intent: 'explain',
    target: null,
    query: originalMessage,
    confidence: 0.5
  };
}
