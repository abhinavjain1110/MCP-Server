import React, { useState, useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import Loader from './Loader';

export default function ChatWindow({ onSendMessage, messages, isLoading }) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 mt-20">
            <div className="text-6xl mb-4">💬</div>
            <h2 className="text-xl font-semibold mb-2">Welcome to DevInsight</h2>
            <p className="text-sm">Ask me to analyze code, find bugs, explain code, or refactor files.</p>
            <div className="mt-6 space-y-2 text-left max-w-md mx-auto">
              <div className="bg-white p-3 rounded-lg shadow text-sm">
                <strong>Try:</strong> "Analyze the code in backend/index.js"
              </div>
              <div className="bg-white p-3 rounded-lg shadow text-sm">
                <strong>Try:</strong> "Explain how authentication works"
              </div>
              <div className="bg-white p-3 rounded-lg shadow text-sm">
                <strong>Try:</strong> "Find the bug in this traceback: [paste error]"
              </div>
            </div>
          </div>
        )}
        
        {messages.map((message, index) => (
          <MessageBubble key={index} message={message} />
        ))}
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white rounded-lg shadow-md p-4 max-w-2xl">
              <Loader />
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t bg-white p-4">
        <div className="flex space-x-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about code, find bugs, or request refactoring..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}

