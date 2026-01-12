/**
 * NLP-style message parser for DevInsight
 * Determines intent and extracts target information from user messages
 */

export function parseUserMessage(message) {
  const lower = message.toLowerCase().trim();
  const words = lower.split(/\s+/);
  
  // Intent classification patterns
  const intents = {
    analyze: {
      patterns: [
        /analyze\s+(?:the\s+)?code\s+(?:in\s+)?(.+)/i,
        /analyze\s+(.+)/i,
        /code\s+analysis\s+(?:of\s+)?(.+)/i,
        /complexity\s+(?:of\s+)?(.+)/i
      ],
      keywords: ['analyze', 'analysis', 'complexity', 'metrics', 'quality']
    },
    explain: {
      patterns: [
        /explain\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i,
        /what\s+does\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)\s+do/i,
        /how\s+does\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)\s+work/i,
        /describe\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i
      ],
      keywords: ['explain', 'what', 'how', 'describe', 'understand', 'meaning']
    },
    findBug: {
      patterns: [
        /(?:TypeError|ReferenceError|SyntaxError|Error|Exception|Traceback)/i,
        /at\s+\S+:\d+:\d+/,
        /stack\s+trace/i,
        /error\s+(?:in|at|on)\s+(.+)/i
      ],
      keywords: ['error', 'bug', 'traceback', 'exception', 'failed', 'crash']
    },
    refactor: {
      patterns: [
        /refactor\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i,
        /improve\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i,
        /clean\s+up\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i,
        /optimize\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i
      ],
      keywords: ['refactor', 'improve', 'clean', 'optimize', 'restructure']
    },
    runTests: {
      patterns: [
        /run\s+tests/i,
        /execute\s+tests/i,
        /test\s+(?:the\s+)?(?:code|project)/i,
        /npm\s+test/i,
        /jest/i
      ],
      keywords: ['test', 'run test', 'execute test', 'jest', 'mocha']
    },
    gitHistory: {
      patterns: [
        /git\s+history/i,
        /commit\s+history/i,
        /show\s+commits/i,
        /git\s+log/i,
        /(?:git|commit|history).*?(?:about|for|related to)\s*(.+)/i
      ],
      keywords: ['git', 'commit', 'history', 'log', 'changes']
    }
  };
  
  // Check for stack trace patterns first (highest priority)
  const hasStackTrace = /(?:TypeError|ReferenceError|SyntaxError|Error|Exception|Traceback)/i.test(message) ||
                       /at\s+\S+:\d+:\d+/.test(message) ||
                       /File\s+"[^"]+",\s+line\s+\d+/.test(message);
  
  if (hasStackTrace) {
    return {
      intent: 'findBug',
      target: null,
      query: message,
      confidence: 0.95
    };
  }
  
  // Score each intent
  const scores = {};
  
  for (const [intent, config] of Object.entries(intents)) {
    let score = 0;
    
    // Pattern matching
    for (const pattern of config.patterns) {
      const match = message.match(pattern);
      if (match) {
        score += 0.5;
        if (match[1]) {
          return {
            intent,
            target: match[1].trim(),
            query: message,
            confidence: 0.9
          };
        }
      }
    }
    
    // Keyword matching
    const keywordMatches = config.keywords.filter(kw => 
      lower.includes(kw) || words.some(w => w.includes(kw))
    ).length;
    score += keywordMatches * 0.1;
    
    scores[intent] = score;
  }
  
  // Find highest scoring intent
  const bestIntent = Object.entries(scores)
    .sort((a, b) => b[1] - a[1])[0];
  
  if (bestIntent && bestIntent[1] > 0.3) {
    // Try to extract file path from message
    const filePathMatch = message.match(/(?:^|\s)([\w./-]+\.(?:js|jsx|ts|tsx|py|java|cpp|h|hpp|go|rs|rb|php|swift|kt|scala|clj|sh|yaml|yml|json|md))\b/i);
    const target = filePathMatch ? filePathMatch[1] : null;
    
    return {
      intent: bestIntent[0],
      target,
      query: message,
      confidence: Math.min(bestIntent[1], 0.85)
    };
  }
  
  // Default: general explanation
  return {
    intent: 'explain',
    target: null,
    query: message,
    confidence: 0.5
  };
}

