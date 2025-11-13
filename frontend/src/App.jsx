import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import ChatWindow from './components/ChatWindow';
import { mcpAPI } from './services/api';

function App() {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load messages from localStorage on mount
  useEffect(() => {
    const savedMessages = localStorage.getItem('devinsight_messages');
    if (savedMessages) {
      try {
        setMessages(JSON.parse(savedMessages));
      } catch (error) {
        console.error('Failed to load messages:', error);
      }
    }
  }, []);

  // Save messages to localStorage whenever they change
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('devinsight_messages', JSON.stringify(messages));
    }
  }, [messages]);

  const parseUserMessage = (message) => {
    const lower = message.toLowerCase();
    
    // Analyze code
    const analyzeMatch = message.match(/analyze\s+(?:the\s+)?code\s+(?:in\s+)?(.+)/i);
    if (analyzeMatch) {
      return { type: 'analyze', filePath: analyzeMatch[1].trim() };
    }
    
    // Explain code
    const explainMatch = message.match(/explain\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i);
    if (explainMatch && !lower.includes('bug') && !lower.includes('error')) {
      return { type: 'explain', filePath: explainMatch[1].trim(), query: message };
    }
    
    // Find bug
    if (lower.includes('bug') || lower.includes('error') || lower.includes('traceback') || lower.includes('stack trace')) {
      return { type: 'findBug', traceback: message };
    }
    
    // Refactor
    const refactorMatch = message.match(/refactor\s+(?:the\s+)?(?:code\s+)?(?:in\s+)?(.+)/i);
    if (refactorMatch) {
      return { type: 'refactor', filePath: refactorMatch[1].trim() };
    }
    
    // Run tests
    if (lower.includes('test') && (lower.includes('run') || lower.includes('execute'))) {
      return { type: 'runTests' };
    }
    
    // Git history
    if (lower.includes('git') || lower.includes('commit') || lower.includes('history')) {
      const queryMatch = message.match(/(?:git|commit|history).*?(?:about|for|related to)?\s*(.+)/i);
      return { type: 'gitHistory', query: queryMatch ? queryMatch[1].trim() : null };
    }
    
    // Default: try to explain
    return { type: 'explain', query: message };
  };

  const handleSendMessage = async (message) => {
    // Add user message
    const userMessage = {
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
    };
    
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const parsed = parseUserMessage(message);
      let response;

      switch (parsed.type) {
        case 'analyze':
          response = await mcpAPI.analyzeCode(parsed.filePath);
          break;
        case 'explain':
          if (parsed.filePath) {
            response = await mcpAPI.explainCode(parsed.filePath, parsed.query);
          } else {
            // Generic explanation query
            response = {
              success: true,
              tool: 'explain',
              data: {
                explanation: `I can help explain code! Try asking me to "explain the code in [file path]" or ask a specific question about code functionality.`
              }
            };
          }
          break;
        case 'findBug':
          response = await mcpAPI.findBug(parsed.traceback);
          break;
        case 'refactor':
          response = await mcpAPI.refactor(parsed.filePath);
          break;
        case 'runTests':
          response = await mcpAPI.runTests();
          break;
        case 'gitHistory':
          response = await mcpAPI.gitHistory(parsed.query);
          break;
        default:
          response = {
            success: true,
            tool: 'help',
            data: {
              explanation: `I can help you with:
- Analyzing code: "Analyze the code in [file path]"
- Explaining code: "Explain [file path]" or ask a question
- Finding bugs: Paste an error traceback
- Refactoring: "Refactor [file path]"
- Running tests: "Run tests"
- Git history: "Show git history" or "Git commits about [topic]"`
            }
          };
      }

      const assistantMessage = {
        role: 'assistant',
        content: response.data?.explanation || response.data?.rootCause || JSON.stringify(response.data, null, 2),
        tool: response.tool,
        data: response.data,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage = {
        role: 'assistant',
        content: `Error: ${error.message || 'Something went wrong. Please check that the backend server is running and try again.'}`,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-slate-50 via-blue-50/50 to-indigo-50/50 overflow-hidden">
      <Header />
      <div className="flex-1 overflow-hidden relative">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.05),transparent_50%)] pointer-events-none"></div>
        <ChatWindow
          messages={messages}
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}

export default App;


