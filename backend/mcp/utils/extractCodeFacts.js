import fs from 'fs/promises';
import path from 'path';

/**
 * Deterministic code facts extractor (regex + heuristics)
 * Input: absolute file path
 * Output: structured facts object (no AI)
 */
export async function extractCodeFacts(absolutePath) {
  if (!absolutePath) throw new Error('absolutePath is required');

  const content = await fs.readFile(absolutePath, 'utf-8');
  const lines = content.split(/\r?\n/);

  const facts = {
    filePath: path.resolve(absolutePath),
    fileName: path.basename(absolutePath),
    fileSize: Buffer.byteLength(content, 'utf8'),
    lineCount: lines.length,
    imports: [], // exact import text lines
    exports: [], // exported function/class names
    functions: [], // { name, params }
    usesAsyncAwait: false,
    hasTryCatch: false,
    flowIndicators: { if: 0, for: 0, switch: 0 },
    internalDependencies: [] // local imports only
  };

  const importRe = /^\s*import\s+[^\n]+from\s+['"]([^'"]+)['"];?\s*$/;
  const importRequireRe = /^\s*(?:const|let|var)\s+[^=]+=\s*require\(['"]([^'"]+)['"]\);?\s*$/;
  const exportFuncRe = /^\s*export\s+(?:default\s+)?function\s+([\w$_]+)\s*\(([^)]*)\)/;
  const exportConstRe = /^\s*export\s+(?:const|let|var)\s+([\w$_]+)\s*=/;
  const moduleExportsRe = /^\s*module\.exports\s*=\s*([\w$_]+)/;
  const funcDeclRe = /^\s*(?:async\s+)?function\s+([\w$_]+)\s*\(([^)]*)\)/;
  const arrowAssignRe = /^\s*(?:const|let|var)\s+([\w$_]+)\s*=\s*(?:async\s*)?\(?([^=]*)\)?\s*=>/;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) continue;

    // Imports
    let m = raw.match(importRe);
    if (m) {
      facts.imports.push(raw.trim());
      const mod = m[1];
      if (mod.startsWith('.') || mod.startsWith('/')) facts.internalDependencies.push(mod);
      continue;
    }
    m = raw.match(importRequireRe);
    if (m) {
      facts.imports.push(raw.trim());
      const mod = m[1];
      if (mod.startsWith('.') || mod.startsWith('/')) facts.internalDependencies.push(mod);
      continue;
    }

    // Exports
    let ex = raw.match(exportFuncRe);
    if (ex) {
      facts.exports.push(ex[1]);
      facts.functions.push({ name: ex[1], params: ex[2].split(',').map(p => p.trim()).filter(Boolean) });
      continue;
    }
    ex = raw.match(exportConstRe);
    if (ex) {
      facts.exports.push(ex[1]);
      continue;
    }
    ex = raw.match(moduleExportsRe);
    if (ex) {
      facts.exports.push(ex[1]);
      continue;
    }

    // Functions
    let fd = raw.match(funcDeclRe);
    if (fd) {
      facts.functions.push({ name: fd[1], params: fd[2].split(',').map(p => p.trim()).filter(Boolean) });
      if (/^\s*async\s+function/.test(raw)) facts.usesAsyncAwait = true;
      continue;
    }
    fd = raw.match(arrowAssignRe);
    if (fd) {
      facts.functions.push({ name: fd[1], params: fd[2].split(',').map(p => p.trim()).filter(Boolean) });
      if (/=>\s*\{?\s*async?/.test(raw) || /^\s*(?:const|let|var)\s+\w+\s*=\s*async/.test(raw)) facts.usesAsyncAwait = true;
      continue;
    }

    if (line.includes('await ')) facts.usesAsyncAwait = true;
    if (line.startsWith('try') || line.startsWith('catch') || line.startsWith('finally')) facts.hasTryCatch = true;

    // Flow indicators
    if (line.startsWith('if ') || line.startsWith('if(') || /\bif\b/.test(line)) facts.flowIndicators.if += (line.match(/\bif\b/g) || []).length;
    if (line.startsWith('for ') || /\bfor\b/.test(line)) facts.flowIndicators.for += (line.match(/\bfor\b/g) || []).length;
    if (line.startsWith('switch ') || /\bswitch\b/.test(line)) facts.flowIndicators.switch += (line.match(/\bswitch\b/g) || []).length;
  }

  // De-duplicate internalDependencies
  facts.internalDependencies = Array.from(new Set(facts.internalDependencies));

  return facts;
}

export default { extractCodeFacts };
