import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import CodeDiffViewer from './CodeDiffViewer';

// Tool icons mapping
const toolIcons = {
  analyzeCode: '📊',
  explainCode: '💡',
  findBug: '🐛',
  refactor: '🔧',
  runTests: '🧪',
  gitHistory: '📜',
};

// Tool colors mapping
const toolColors = {
  analyzeCode: { bg: 'from-blue-50 to-cyan-50', border: 'border-blue-200', text: 'text-blue-700', badge: 'bg-blue-100 text-blue-700' },
  explainCode: { bg: 'from-purple-50 to-pink-50', border: 'border-purple-200', text: 'text-purple-700', badge: 'bg-purple-100 text-purple-700' },
  findBug: { bg: 'from-red-50 to-orange-50', border: 'border-red-200', text: 'text-red-700', badge: 'bg-red-100 text-red-700' },
  refactor: { bg: 'from-indigo-50 to-violet-50', border: 'border-indigo-200', text: 'text-indigo-700', badge: 'bg-indigo-100 text-indigo-700' },
  runTests: { bg: 'from-green-50 to-emerald-50', border: 'border-green-200', text: 'text-green-700', badge: 'bg-green-100 text-green-700' },
  gitHistory: { bg: 'from-amber-50 to-yellow-50', border: 'border-amber-200', text: 'text-amber-700', badge: 'bg-amber-100 text-amber-700' },
};

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);

  // Copy to clipboard function
  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Reusable markdown renderer with syntax highlighting
  const renderMarkdown = (content) => {
    if (!content) return null;
    return (
      <ReactMarkdown
        components={{
          code({ node, inline, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const codeString = String(children).replace(/\n$/, '');
            
            if (!inline && match) {
              return (
                <div className="relative group my-4 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 shadow-lg">
                  <div className="flex items-center justify-between bg-gray-800 px-4 py-2">
                    <span className="text-xs font-semibold text-gray-300 uppercase tracking-wide">
                      {match[1]}
                    </span>
                    <button
                      onClick={() => copyToClipboard(codeString)}
                      className="text-xs text-gray-400 hover:text-white transition-colors px-2 py-1 rounded hover:bg-gray-700 flex items-center gap-1"
                      title="Copy code"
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
                    language={match[1]}
                    PreTag="div"
                    customStyle={{
                      margin: 0,
                      padding: '1rem',
                      fontSize: '0.875rem',
                      background: '#1e1e1e',
                    }}
                    {...props}
                  >
                    {codeString}
                  </SyntaxHighlighter>
                </div>
              );
            }
            return (
              <code className="bg-gray-100 dark:bg-gray-800 text-pink-600 dark:text-pink-400 px-1.5 py-0.5 rounded text-sm font-mono" {...props}>
                {children}
              </code>
            );
          },
          p: ({ children }) => <p className="mb-3 leading-relaxed text-gray-700 dark:text-gray-300">{children}</p>,
          h1: ({ children }) => <h1 className="text-2xl font-bold mb-4 mt-6 text-gray-900 dark:text-gray-100">{children}</h1>,
          h2: ({ children }) => <h2 className="text-xl font-bold mb-3 mt-5 text-gray-900 dark:text-gray-100">{children}</h2>,
          h3: ({ children }) => <h3 className="text-lg font-semibold mb-2 mt-4 text-gray-900 dark:text-gray-100">{children}</h3>,
          ul: ({ children }) => <ul className="list-disc list-inside mb-3 space-y-1 text-gray-700 dark:text-gray-300">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal list-inside mb-3 space-y-1 text-gray-700 dark:text-gray-300">{children}</ol>,
          li: ({ children }) => <li className="ml-4">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-blue-500 pl-4 italic my-3 text-gray-600 dark:text-gray-400">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a href={href} className="text-blue-600 dark:text-blue-400 hover:underline" target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {typeof content === 'string' ? content : String(content)}
      </ReactMarkdown>
    );
  };

  const renderContent = () => {
    try {
      if (isUser) {
        return <p className="text-white leading-relaxed">{message.content}</p>;
      }

      const data = message.data;
      
      // Fallback renderer: if data is missing or is just a string, render as markdown
      // Also handle cases where content exists but data might be null
      if (!data || typeof data === 'string') {
        const contentToRender = message.content || data || 'No content available';
        return renderMarkdown(contentToRender);
      }
      
      // If we have content but no specific tool rendering, render the content
      if (message.content && !message.tool) {
        return renderMarkdown(message.content);
      }

      // Render based on tool type
      switch (message.tool) {
      case 'analyzeCode':
        const analyzeColors = toolColors.analyzeCode;
        return (
          <div className="space-y-4">
            <div className={`bg-black border border-gray-800 p-5 rounded-xl shadow-md`}>
              <h3 className={`font-bold text-lg text-white mb-4 flex items-center gap-2`}>
                <span className="text-2xl">{toolIcons.analyzeCode}</span>
                Code Analysis
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-black p-3 rounded-lg border border-gray-800 text-white">
                  <span className="text-gray-300 text-sm">Total Lines</span>
                  <div className={`text-xl font-bold text-white mt-1`}>{data.metrics?.totalLines || 'N/A'}</div>
                </div>
                <div className="bg-black p-3 rounded-lg border border-gray-800 text-white">
                  <span className="text-gray-300 text-sm">Functions</span>
                  <div className={`text-xl font-bold text-white mt-1`}>{data.metrics?.totalFunctions || 'N/A'}</div>
                </div>
                <div className="bg-black p-3 rounded-lg border border-gray-800 text-white">
                  <span className="text-gray-300 text-sm">Avg Complexity</span>
                  <div className={`text-xl font-bold text-white mt-1`}>{data.metrics?.avgCyclomatic || 'N/A'}</div>
                </div>
                <div className="bg-black p-3 rounded-lg border border-gray-800 text-white">
                  <span className="text-gray-300 text-sm">Maintainability</span>
                  <div className={`text-xl font-bold text-white mt-1`}>{data.metrics?.maintainabilityIndex || 'N/A'}/100</div>
                </div>
              </div>
            </div>

            {data.linting && (data.linting.warnings > 0 || data.linting.errors > 0) && (
              <div className="bg-black border border-yellow-700 p-5 rounded-xl shadow-md text-white">
                <h4 className="font-bold text-yellow-400 mb-3 flex items-center gap-2">
                  <span>⚠️</span>
                  Linting Issues ({data.linting.errors} errors, {data.linting.warnings} warnings)
                </h4>
                <div className="space-y-2 text-sm">
                  {data.linting.issues?.slice(0, 5).map((issue, idx) => (
                    <div key={idx} className="bg-black p-2 rounded border border-yellow-800 text-yellow-300">
                      <span className="font-semibold">Line {issue.line}:</span> {issue.message}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {data.smells && data.smells.length > 0 && (
              <div className="bg-black border border-orange-800 p-5 rounded-xl shadow-md text-white">
                <h4 className="font-bold text-orange-300 mb-3 flex items-center gap-2">
                  <span>👃</span>
                  Code Smells
                </h4>
                <ul className="list-disc list-inside space-y-2 text-sm text-orange-300">
                  {data.smells.map((smell, idx) => (
                    <li key={idx} className="bg-black p-2 rounded border border-gray-800">{smell.message}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );

      case 'explainCode':
        const explainColors = toolColors.explainCode;
        const explanationContent = message.content || data?.explanation || data?.analysis || 'No explanation available';
        return (
          <div className="space-y-4">
            <div className={`bg-black border border-gray-800 p-5 rounded-xl shadow-md`}>
              <h3 className={`font-bold text-lg text-white mb-4 flex items-center gap-2`}>
                <span className="text-2xl">{toolIcons.explainCode}</span>
                Code Explanation
              </h3>
              <div className="text-white">
                {renderMarkdown(explanationContent)}
              </div>
              {data?.filePath && (
                <div className="mt-4 text-sm text-gray-300">
                  <strong>File:</strong> {data.filePath}
                </div>
              )}
            </div>
          </div>
        );

      case 'findBug':
        const bugColors = toolColors.findBug;
        return (
          <div className="space-y-4">
            {(data.error || message.content) && (
              <div className={`bg-black border border-red-700 p-5 rounded-xl shadow-md`}>
                <h3 className={`font-bold text-lg text-white mb-3 flex items-center gap-2`}>
                  <span className="text-2xl">{toolIcons.findBug}</span>
                  Error Analysis
                </h3>
                <div className="bg-black p-4 rounded-lg border border-red-800">
                  <p className="text-red-400 font-mono text-sm whitespace-pre-wrap">{data.error || message.content}</p>
                </div>
              </div>
            )}

            {renderMarkdown(message.content || data.rootCause || data.analysis || data.explanation)}

            {data.suggestions && data.suggestions.length > 0 && (
              <div className="bg-black border border-green-800 p-5 rounded-xl shadow-md text-white">
                <h4 className="font-bold text-green-300 mb-3 flex items-center gap-2">
                  <span>💡</span>
                  Suggestions
                </h4>
                <ul className="list-disc list-inside space-y-2 text-sm text-green-300">
                  {data.suggestions.map((suggestion, idx) => (
                    <li key={idx} className="bg-black p-2 rounded border border-gray-800">
                      {suggestion.text || suggestion}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );

      case 'refactor':
        const refactorColors = toolColors.refactor;
        return (
          <div className="space-y-4">
            <div className={`bg-gradient-to-br ${refactorColors.bg} ${refactorColors.border} border p-5 rounded-xl shadow-md`}>
              <h3 className={`font-bold text-lg ${refactorColors.text} mb-4 flex items-center gap-2`}>
                <span className="text-2xl">{toolIcons.refactor}</span>
                Refactoring Results
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/60 backdrop-blur-sm p-3 rounded-lg">
                  <span className="text-gray-600 text-sm">Lines Added</span>
                  <div className={`text-xl font-bold text-green-600 mt-1`}>{data.changes?.linesAdded || 0}</div>
                </div>
                <div className="bg-white/60 backdrop-blur-sm p-3 rounded-lg">
                  <span className="text-gray-600 text-sm">Lines Removed</span>
                  <div className={`text-xl font-bold text-red-600 mt-1`}>{data.changes?.linesRemoved || 0}</div>
                </div>
              </div>
            </div>
            
            {data.diff && (
              <div className="rounded-xl overflow-hidden shadow-lg">
                <CodeDiffViewer diff={data.diff} />
              </div>
            )}
            
            {data.rationale && (
              <div className="bg-gradient-to-br from-gray-50 to-slate-50 border border-gray-200 p-5 rounded-xl shadow-md">
                <h4 className="font-bold mb-3 flex items-center gap-2">
                  <span>📝</span>
                  Rationale
                </h4>
                <div className="text-sm">{renderMarkdown(data.rationale)}</div>
              </div>
            )}
          </div>
        );

      case 'runTests':
        const testColors = toolColors.runTests;
        return (
          <div className="space-y-4">
            <div className={`bg-gradient-to-br ${data.success ? 'from-green-50 to-emerald-50 border-green-200' : 'from-red-50 to-rose-50 border-red-200'} border p-5 rounded-xl shadow-md`}>
              <h3 className={`font-bold text-lg mb-4 flex items-center gap-2 ${data.success ? 'text-green-700' : 'text-red-700'}`}>
                <span className="text-2xl">{toolIcons.runTests}</span>
                Test Results
                {data.success ? ' ✅' : ' ❌'}
              </h3>
              <div className="grid grid-cols-4 gap-4">
                <div className="bg-white/60 backdrop-blur-sm p-3 rounded-lg text-center">
                  <div className="text-gray-600 text-xs mb-1">Total</div>
                  <div className="text-xl font-bold text-gray-800">{data.summary?.total || 0}</div>
                </div>
                <div className="bg-white/60 backdrop-blur-sm p-3 rounded-lg text-center">
                  <div className="text-gray-600 text-xs mb-1">Passed</div>
                  <div className="text-xl font-bold text-green-600">{data.summary?.passed || 0}</div>
                </div>
                <div className="bg-white/60 backdrop-blur-sm p-3 rounded-lg text-center">
                  <div className="text-gray-600 text-xs mb-1">Failed</div>
                  <div className="text-xl font-bold text-red-600">{data.summary?.failed || 0}</div>
                </div>
                <div className="bg-white/60 backdrop-blur-sm p-3 rounded-lg text-center">
                  <div className="text-gray-600 text-xs mb-1">Skipped</div>
                  <div className="text-xl font-bold text-gray-600">{data.summary?.skipped || 0}</div>
                </div>
              </div>
            </div>
            
            {data.failures && data.failures.length > 0 && (
              <div className="bg-gradient-to-br from-red-50 to-rose-50 border border-red-200 p-5 rounded-xl shadow-md">
                <h4 className="font-bold text-red-900 mb-3 flex items-center gap-2">
                  <span>❌</span>
                  Failures ({data.failures.length})
                </h4>
                <div className="space-y-3 text-sm">
                  {data.failures.slice(0, 5).map((failure, idx) => (
                    <div key={idx} className="bg-white/60 backdrop-blur-sm p-3 rounded-lg text-red-800">
                      <div className="font-semibold mb-1">
                        <span className="text-red-600">{failure.test}</span> in <span className="text-gray-600">{failure.file}</span>
                      </div>
                      <p className="text-xs text-red-600 mt-1 whitespace-pre-wrap">{failure.message?.substring(0, 200) || ''}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {data.aiSummary && (
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 p-5 rounded-xl shadow-md">
                <h4 className="font-bold text-blue-900 mb-3 flex items-center gap-2">
                  <span>🤖</span>
                  AI Summary
                </h4>
                <div className="text-sm">
                  {renderMarkdown(message.content || (typeof data.aiSummary === 'string' ? data.aiSummary : (data.aiSummary?.text || data.aiSummary?.content || JSON.stringify(data.aiSummary))))}
                </div>
              </div>
            )}
            
            {(!data.summary && !data.failures && !data.aiSummary) && renderMarkdown(message.content)}
          </div>
        );

      case 'gitHistory':
        const gitColors = toolColors.gitHistory;
        return (
          <div className="space-y-4">
            <div className={`bg-gradient-to-br ${gitColors.bg} ${gitColors.border} border p-5 rounded-xl shadow-md`}>
              <h3 className={`font-bold text-lg ${gitColors.text} mb-3 flex items-center gap-2`}>
                <span className="text-2xl">{toolIcons.gitHistory}</span>
                Git History
              </h3>
              <p className="text-sm text-amber-800 bg-white/60 backdrop-blur-sm p-3 rounded-lg">
                Found <span className="font-bold">{data.totalCommits || 0}</span> commit(s) {data.query !== 'all' ? `matching "${data.query}"` : ''}
              </p>
            </div>
            
            {data.commits && data.commits.length > 0 && (
              <div className="space-y-3">
                {data.commits.slice(0, 10).map((commit, idx) => (
                  <div key={idx} className="bg-gradient-to-br from-white to-gray-50 p-4 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">{commit.hash?.substring(0, 7)}</span>
                      <span className="text-xs text-gray-500">{new Date(commit.date * 1000).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm font-semibold text-gray-900 mb-2">{commit.message}</p>
                    <div className="flex items-center gap-3 text-xs text-gray-600">
                      <span>👤 {commit.author?.name || 'Unknown'}</span>
                      <span className="text-green-600">+{commit.stats?.insertions || 0}</span>
                      <span className="text-red-600">-{commit.stats?.deletions || 0}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {data.summary && (
              <div className="bg-gradient-to-br from-gray-50 to-slate-50 border border-gray-200 p-5 rounded-xl shadow-md">
                {renderMarkdown(message.content || data.summary || data.explanation)}
              </div>
            )}
          </div>
        );

      default:
        return renderMarkdown(message.content);
    }
    } catch (error) {
      console.error('Error rendering message content:', error);
      return (
        <div className="text-red-600 text-sm">
          <p>⚠️ Error rendering message. Displaying raw content:</p>
          <pre className="mt-2 text-xs bg-red-50 p-2 rounded overflow-auto">
            {typeof message.content === 'string' ? message.content : JSON.stringify(message.content || message.data || 'No content available')}
          </pre>
        </div>
      );
    }
  };

  const toolColor = message.tool ? toolColors[message.tool] : null;
  
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-6`}>
      <div
        className={`max-w-3xl w-full rounded-2xl shadow-xl p-6 ${
          isUser
            ? 'bg-gray-900 text-white border border-gray-800'
            : `bg-black text-gray-100 border border-gray-900 ${toolColor ? '' : ''}`
        }`}
      >
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-900">
          <div className="flex items-center gap-3">
            {!isUser && message.tool && (
              <span className="text-2xl">{toolIcons[message.tool] || '💬'}</span>
            )}
            <span className={`text-sm font-bold ${isUser ? 'text-white' : 'text-gray-100'}`}> 
              {isUser ? 'You' : 'DevInsight'}
            </span>
          </div>
          {!isUser && message.tool && (
            <span className={`text-xs font-semibold px-3 py-1.5 rounded-full bg-gray-900 text-gray-400 border border-gray-800`}>
              {message.tool}
            </span>
          )}
          {message.timestamp && (
            <span className={`text-xs ${isUser ? 'text-gray-400' : 'text-gray-600'}`}>
              {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
        <div className="prose prose-sm max-w-none text-gray-200">{renderContent()}</div>
      </div>
    </div>
  );
}

