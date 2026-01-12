import React, { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

export default function CodeDiffViewer({ diff }) {
  const [copied, setCopied] = useState(false);
  
  if (!diff) return null;

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(diff);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <div className="bg-black-900 rounded-xl overflow-hidden shadow-2xl border border-gray-700">
      <div className="bg-gradient-to-r from-gray-800 to-gray-850 px-5 py-3 flex items-center justify-between border-b border-gray-700">
        <div className="flex items-center gap-3">
          <span className="text-lg">📝</span>
          <span className="text-white text-sm font-bold uppercase tracking-wide">Code Diff</span>
        </div>
        <button
          onClick={copyToClipboard}
          className="text-xs text-gray-400 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-gray-700 flex items-center gap-2 border border-gray-600"
          title="Copy diff"
        >
          {copied ? (
            <>
              <span>✓</span> <span>Copied!</span>
            </>
          ) : (
            <>
              <span>📋</span> <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <SyntaxHighlighter
        style={vscDarkPlus}
        language="diff"
        PreTag="div"
        customStyle={{
          margin: 0,
          padding: '1.25rem',
          fontSize: '0.875rem',
          background: '#1e1e1e',
          lineHeight: '1.6',
        }}
      >
        {diff}
      </SyntaxHighlighter>
    </div>
  );
}


