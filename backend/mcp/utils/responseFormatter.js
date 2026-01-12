/**
 * Standard response formatter for all MCP tools
 * Ensures consistent API response structure across all endpoints
 */

export function formatToolResponse(tool, data, message = null) {
  // Generate default message if not provided
  if (!message) {
    message = generateDefaultMessage(tool, data);
  }
  
  return {
    success: true,
    tool,
    message,
    data
  };
}

export function formatErrorResponse(tool, error, message = null) {
  return {
    success: false,
    tool,
    message: message || `Error in ${tool}: ${error.message || error}`,
    error: error.message || String(error),
    data: null
  };
}

function generateDefaultMessage(tool, data) {
  switch (tool) {
    case 'analyzeCode':
      return `Code analysis completed for ${data.file || 'file'}. Found ${data.metrics?.totalFunctions || 0} functions with average complexity of ${data.metrics?.avgCyclomatic || 0}.`;
    case 'explainCode':
      return `Code explanation generated for ${data.file || 'file'}.`;
    case 'findBug':
      return data.stack && data.stack.length > 0 
        ? `Bug analysis completed. Found error in ${data.stack[0].file || 'file'} at line ${data.stack[0].line || 'unknown'}.`
        : 'No valid error traceback detected. Please provide a complete stack trace.';
    case 'refactor':
      return `Refactoring completed for ${data.file || 'file'}. ${data.changes?.linesAdded || 0} lines added, ${data.changes?.linesRemoved || 0} lines removed.`;
    case 'runTests':
      return data.success 
        ? `All tests passed (${data.summary?.passed || 0}/${data.summary?.total || 0}).`
        : `Tests completed with ${data.summary?.failed || 0} failure(s) out of ${data.summary?.total || 0} total.`;
    case 'gitHistory':
      return `Found ${data.totalCommits || 0} commit(s)${data.query && data.query !== 'all' ? ` matching "${data.query}"` : ''}.`;
    default:
      return 'Operation completed successfully.';
  }
}

