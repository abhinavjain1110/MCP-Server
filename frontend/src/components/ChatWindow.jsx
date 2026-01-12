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
    <div className="flex flex-col h-full bg-gradient-to-b from-[#0B1224] via-[#0F172A] to-[#0B1224]">
      <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-4 custom-scrollbar">
        {messages.length === 0 && (
          <div className="text-center text-slate-300 mt-16 animate-in fade-in duration-700">
            <div className="text-7xl mb-6 animate-bounce">🌙</div>
            <h2 className="text-3xl font-bold mb-3 bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent">
              Welcome to DevInsight Noir
            </h2>
            <p className="text-lg text-slate-400 mb-8">AI-Powered Code Analysis & Assistance</p>
            <div className="mt-8 space-y-3 text-left max-w-lg mx-auto">
              <div className="bg-white/5 backdrop-blur-sm p-4 rounded-xl shadow-lg shadow-blue-900/30 border border-white/10">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📊</span>
                  <div>
                    <strong className="text-slate-100">Analyze Code</strong>
                    <p className="text-sm text-slate-400 mt-1">"Analyze the code in backend/index.js"</p>
                  </div>
                </div>
              </div>
              <div className="bg-white/5 backdrop-blur-sm p-4 rounded-xl shadow-lg shadow-blue-900/30 border border-white/10">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">💡</span>
                  <div>
                    <strong className="text-slate-100">Explain Code</strong>
                    <p className="text-sm text-slate-400 mt-1">"Explain how authentication works"</p>
                  </div>
                </div>
              </div>
              <div className="bg-white/5 backdrop-blur-sm p-4 rounded-xl shadow-lg shadow-blue-900/30 border border-white/10">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🐛</span>
                  <div>
                    <strong className="text-slate-100">Find Bugs</strong>
                    <p className="text-sm text-slate-400 mt-1">"Find the bug in this traceback: [paste error]"</p>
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

      <form onSubmit={handleSubmit} className="border-t border-white/10 bg-[#0B1224]/90 backdrop-blur-xl p-5 shadow-[0_-10px_50px_-30px_rgba(0,0,0,0.8)]">
        <div className="flex gap-3 max-w-5xl mx-auto">
          <div className="flex-1 relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={placeholder}
              className="w-full px-5 py-3.5 pr-12 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/70 focus:border-transparent transition-all bg-white/5 shadow-inner shadow-blue-900/20 disabled:opacity-50 disabled:cursor-not-allowed text-white placeholder:text-slate-500"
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
            className="px-8 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-[0_10px_40px_-20px_rgba(79,70,229,0.8)] font-semibold flex items-center gap-2 min-w-[120px] justify-center"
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


