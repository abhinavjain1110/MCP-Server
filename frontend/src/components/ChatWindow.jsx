import React, { useState, useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import Loader from './Loader';

export default function ChatWindow({ onSendMessage, messages, isLoading, sessionTitle }) {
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

  const placeholder =
    sessionTitle && sessionTitle !== 'New chat'
      ? `Continue "${sessionTitle}"...`
      : 'Ask about code, find bugs, or request refactoring...';

  return (
    <div className="flex flex-col h-full bg-gray-50 text-gray-900">
      <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-4 custom-scrollbar">
        {messages.length === 0 && (
          <div className="text-center text-gray-600 mt-12">
            <div className="text-6xl mb-4">💡</div>
            <h2 className="text-2xl font-semibold mb-2">Welcome to DevInsight</h2>
            <p className="text-sm text-gray-500 mb-6">AI-assisted code analysis — clear, deterministic results.</p>
            <div className="mt-6 space-y-3 text-left max-w-lg mx-auto">
              <div className="bg-white border border-gray-100 p-3 rounded-md">
                <div className="flex items-center gap-3">
                  <span className="text-xl">📊</span>
                  <div>
                    <strong className="text-gray-800">Analyze Code</strong>
                    <p className="text-sm text-gray-500 mt-1">"Analyze the code in backend/index.js"</p>
                  </div>
                </div>
              </div>
              <div className="bg-white border border-gray-100 p-3 rounded-md">
                <div className="flex items-center gap-3">
                  <span className="text-xl">💡</span>
                  <div>
                    <strong className="text-gray-800">Explain Code</strong>
                    <p className="text-sm text-gray-500 mt-1">"Explain how authentication works"</p>
                  </div>
                </div>
              </div>
              <div className="bg-white border border-gray-100 p-3 rounded-md">
                <div className="flex items-center gap-3">
                  <span className="text-xl">🐛</span>
                  <div>
                    <strong className="text-gray-800">Find Bugs</strong>
                    <p className="text-sm text-gray-500 mt-1">"Find the bug in this traceback: [paste error]"</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {messages.map((message, index) => (
          <MessageBubble key={index} message={message} />
        ))}
        
        {isLoading && (
          <div className="flex justify-start animate-in fade-in slide-in-from-left-4 duration-500">
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl shadow-xl shadow-blue-900/30 p-6 max-w-2xl border border-white/10">
              <Loader />
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t border-gray-100 bg-white p-4">
        <div className="flex gap-3 max-w-5xl mx-auto">
          <div className="flex-1 relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={placeholder}
              className="w-full px-4 py-3 pr-12 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-transparent transition-all bg-white disabled:opacity-50 disabled:cursor-not-allowed text-gray-800 placeholder:text-gray-400"
              disabled={isLoading}
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium flex items-center gap-2 min-w-[100px] justify-center"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Sending...</span>
              </>
            ) : (
              <>
                <span>Send</span>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}


