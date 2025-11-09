import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import CodeDiffViewer from './CodeDiffViewer';

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';

  const renderContent = () => {
    if (isUser) {
      return <p className="text-gray-800">{message.content}</p>;
    }

    const data = message.data;
    if (!data) {
      return <ReactMarkdown>{message.content}</ReactMarkdown>;
    }

    // Render based on tool type
    switch (message.tool) {
      case 'analyzeCode':
        return (
          <div className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-2">Code Analysis</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Total Lines:</span>
                  <span className="ml-2 font-semibold">{data.metrics?.totalLines}</span>
                </div>
                <div>
                  <span className="text-gray-600">Functions:</span>
                  <span className="ml-2 font-semibold">{data.metrics?.totalFunctions}</span>
                </div>
                <div>
                  <span className="text-gray-600">Avg Complexity:</span>
                  <span className="ml-2 font-semibold">{data.metrics?.avgCyclomatic}</span>
                </div>
                <div>
                  <span className="text-gray-600">Maintainability:</span>
                  <span className="ml-2 font-semibold">{data.metrics?.maintainabilityIndex}/100</span>
                </div>
              </div>
            </div>
            
            {data.linting && (data.linting.warnings > 0 || data.linting.errors > 0) && (
              <div className="bg-yellow-50 p-4 rounded-lg">
                <h4 className="font-semibold text-yellow-900 mb-2">
                  Linting Issues ({data.linting.errors} errors, {data.linting.warnings} warnings)
                </h4>
                <div className="space-y-1 text-sm">
                  {data.linting.issues.slice(0, 5).map((issue, idx) => (
                    <div key={idx} className="text-yellow-800">
                      Line {issue.line}: {issue.message}
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {data.smells && data.smells.length > 0 && (
              <div className="bg-orange-50 p-4 rounded-lg">
                <h4 className="font-semibold text-orange-900 mb-2">Code Smells</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-orange-800">
                  {data.smells.map((smell, idx) => (
                    <li key={idx}>{smell.message}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );

      case 'explainCode':
        return (
          <div className="space-y-4">
            <ReactMarkdown
              components={{
                code({ node, inline, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  return !inline && match ? (
                    <SyntaxHighlighter
                      style={vscDarkPlus}
                      language={match[1]}
                      PreTag="div"
                      {...props}
                    >
                      {String(children).replace(/\n$/, '')}
                    </SyntaxHighlighter>
                  ) : (
                    <code className={className} {...props}>
                      {children}
                    </code>
                  );
                },
              }}
            >
              {data.explanation || message.content}
            </ReactMarkdown>
          </div>
        );

      case 'findBug':
        return (
          <div className="space-y-4">
            <div className="bg-red-50 p-4 rounded-lg border-l-4 border-red-500">
              <h3 className="font-semibold text-red-900 mb-2">Error Analysis</h3>
              <p className="text-red-800 font-mono text-sm">{data.error}</p>
            </div>
            
            <ReactMarkdown
              components={{
                code({ node, inline, className, children, ...props }) {
                  const match = /language-(\w+)/.exec(className || '');
                  return !inline && match ? (
                    <SyntaxHighlighter
                      style={vscDarkPlus}
                      language={match[1]}
                      PreTag="div"
                      {...props}
                    >
                      {String(children).replace(/\n$/, '')}
                    </SyntaxHighlighter>
                  ) : (
                    <code className={className} {...props}>
                      {children}
                    </code>
                  );
                },
              }}
            >
              {data.rootCause || message.content}
            </ReactMarkdown>
            
            {data.suggestions && data.suggestions.length > 0 && (
              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="font-semibold text-green-900 mb-2">Suggestions</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-green-800">
                  {data.suggestions.map((suggestion, idx) => (
                    <li key={idx}>{suggestion.text}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );

      case 'refactor':
        return (
          <div className="space-y-4">
            <div className="bg-purple-50 p-4 rounded-lg">
              <h3 className="font-semibold text-purple-900 mb-2">Refactoring Results</h3>
              <div className="text-sm text-purple-800 mb-4">
                <p>Lines added: {data.changes?.linesAdded || 0}</p>
                <p>Lines removed: {data.changes?.linesRemoved || 0}</p>
              </div>
            </div>
            
            {data.diff && (
              <CodeDiffViewer diff={data.diff} />
            )}
            
            {data.rationale && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Rationale</h4>
                <ReactMarkdown className="text-sm">{data.rationale}</ReactMarkdown>
              </div>
            )}
          </div>
        );

      case 'runTests':
        return (
          <div className="space-y-4">
            <div className={`p-4 rounded-lg ${data.success ? 'bg-green-50' : 'bg-red-50'}`}>
              <h3 className="font-semibold mb-2">
                Test Results
                {data.success ? ' ✅' : ' ❌'}
              </h3>
              <div className="grid grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Total:</span>
                  <span className="ml-2 font-semibold">{data.summary?.total}</span>
                </div>
                <div>
                  <span className="text-gray-600">Passed:</span>
                  <span className="ml-2 font-semibold text-green-600">{data.summary?.passed}</span>
                </div>
                <div>
                  <span className="text-gray-600">Failed:</span>
                  <span className="ml-2 font-semibold text-red-600">{data.summary?.failed}</span>
                </div>
                <div>
                  <span className="text-gray-600">Skipped:</span>
                  <span className="ml-2 font-semibold">{data.summary?.skipped}</span>
                </div>
              </div>
            </div>
            
            {data.failures && data.failures.length > 0 && (
              <div className="bg-red-50 p-4 rounded-lg">
                <h4 className="font-semibold text-red-900 mb-2">Failures</h4>
                <div className="space-y-2 text-sm">
                  {data.failures.slice(0, 5).map((failure, idx) => (
                    <div key={idx} className="text-red-800">
                      <strong>{failure.test}</strong> in {failure.file}
                      <p className="text-xs text-red-600 mt-1">{failure.message.substring(0, 200)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {data.aiSummary && (
              <ReactMarkdown className="text-sm">{data.aiSummary}</ReactMarkdown>
            )}
          </div>
        );

      case 'gitHistory':
        return (
          <div className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-2">Git History</h3>
              <p className="text-sm text-blue-800">
                Found {data.totalCommits} commit(s) {data.query !== 'all' ? `matching "${data.query}"` : ''}
              </p>
            </div>
            
            {data.commits && data.commits.length > 0 && (
              <div className="space-y-2">
                {data.commits.slice(0, 10).map((commit, idx) => (
                  <div key={idx} className="bg-white p-3 rounded border border-gray-200">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-xs text-gray-600">{commit.hash}</span>
                      <span className="text-xs text-gray-500">{new Date(commit.date * 1000).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm font-semibold">{commit.message}</p>
                    <p className="text-xs text-gray-600 mt-1">
                      {commit.author.name} • {commit.stats.insertions}+ / {commit.stats.deletions}-
                    </p>
                  </div>
                ))}
              </div>
            )}
            
            {data.summary && (
              <ReactMarkdown className="text-sm">{data.summary}</ReactMarkdown>
            )}
          </div>
        );

      default:
        return <ReactMarkdown>{message.content}</ReactMarkdown>;
    }
  };

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-2xl rounded-lg shadow-md p-4 ${
          isUser
            ? 'bg-blue-600 text-white'
            : 'bg-white text-gray-800'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold opacity-75">
            {isUser ? 'You' : 'DevInsight'}
          </span>
          {!isUser && message.tool && (
            <span className="text-xs bg-gray-200 px-2 py-1 rounded">
              {message.tool}
            </span>
          )}
        </div>
        <div>{renderContent()}</div>
      </div>
    </div>
  );
}

