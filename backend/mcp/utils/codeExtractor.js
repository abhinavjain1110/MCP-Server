import path from 'path';

/**
 * Lightweight static extractor for JavaScript/TypeScript files.
 * Returns factual tokens that are safe to hand to a deterministic model.
 */
export function extractFacts(fileContent, filePath = '') {
  const lines = fileContent.split('\n');
  const fileSize = fileContent.length;
  const linesOfCode = lines.length;

  const imports = [];
  const exports = [];
  const functions = [];

  const importRe = /^(?:import\s+([\s\S]+?)\s+from\s+['"](.+?)['"];?|const\s+([\w$_]+)\s*=\s*require\(['"](.+?)['"]\))/;
  const exportRe = /^export\s+(default\s+)?(function|const|class)?\s*([\w$_-]+)?/;
  const moduleExportsRe = /module\.exports\s*=\s*([\w$_]+)/;
  const funcDeclRe = /^\s*(?:async\s+)?function\s+([\w$_]+)\s*\(([^)]*)\)/;
  const arrowAssignRe = /^\s*(?:const|let|var)\s+([\w$_]+)\s*=\s*(?:async\s*)?\(?([^=]*)\)?\s*=>/;

  let hasTryCatch = false;
  let asyncUsage = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // imports / requires
    const im = line.match(importRe);
    if (im) {
      const module = im[2] || im[4];
      imports.push({ raw: line, module });
      continue;
    }

    // exports
    const ex = line.match(exportRe);
    if (ex) {
      exports.push({ raw: line, name: ex[3] || (ex[1] ? 'default' : null) });
      continue;
    }

    const me = line.match(moduleExportsRe);
    if (me) {
      exports.push({ raw: line, name: me[1] });
      continue;
    }

    // function declarations
    const fd = line.match(funcDeclRe);
    if (fd) {
      const name = fd[1];
      const params = fd[2].split(',').map(p => p.trim()).filter(Boolean);
      const isAsync = /^\s*async\s+function/.test(lines[i]);
      functions.push({ name, params, isAsync });
      if (isAsync) asyncUsage = true;
      continue;
    }

    const aa = line.match(arrowAssignRe);
    if (aa) {
      const name = aa[1];
      const params = aa[2].split(',').map(p => p.trim()).filter(Boolean);
      const isAsync = /^\s*(?:const|let|var)\s+[\w$_]+\s*=\s*async/.test(lines[i]);
      functions.push({ name, params, isAsync });
      if (isAsync) asyncUsage = true;
      continue;
    }

    if (line.includes('await ')) asyncUsage = true;
    if (line.startsWith('try') || line.startsWith('catch') || line.startsWith('finally')) {
      hasTryCatch = true;
    }
  }

  const exportedSymbols = exports.map(e => e.name).filter(Boolean);

  // Heuristic role from path
  const role = (() => {
    const p = (filePath || '').replace(/\\/g, '/');
    if (p.includes('/routes/') || p.includes('/routes.js')) return 'route';
    if (p.includes('/models/') || p.includes('/schema/')) return 'model';
    if (p.includes('/tools/') || p.includes('/scripts/')) return 'tool';
    if (p.includes('/utils/') || p.includes('/lib/')) return 'utility';
    if (p.includes('/mcp/')) return 'mcp-module';
    return 'module';
  })();

  return {
    filePath,
    role,
    fileSize,
    linesOfCode,
    imports,
    exports,
    exportedSymbols,
    functions,
    asyncUsage,
    hasTryCatch
  };
}

export default { extractFacts };
