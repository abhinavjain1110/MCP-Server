import React from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

export default function CodeDiffViewer({ diff }) {
  if (!diff) return null;

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <div className="bg-gray-800 px-4 py-2 text-white text-sm font-semibold">
        Code Diff
      </div>
      <SyntaxHighlighter
        style={vscDarkPlus}
        language="diff"
        PreTag="div"
        customStyle={{
          margin: 0,
          padding: '1rem',
          fontSize: '0.875rem',
        }}
      >
        {diff}
      </SyntaxHighlighter>
    </div>
  );
}

