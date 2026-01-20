import { explainCode } from './mcp/tools/explainCode.js';
import { analyzeCode } from './mcp/tools/analyzeCode.js';
import { findBug } from './mcp/tools/findBug.js';

async function run() {
  const target = 'mcp/tools/refactor.js';
  console.log('--- explainCode ---');
  try {
    const r = await explainCode(target, null);
    console.log(JSON.stringify(r, null, 2));
  } catch (e) {
    console.error('explainCode error', e.message);
  }

  console.log('\n--- analyzeCode ---');
  try {
    const r = await analyzeCode(target);
    console.log(JSON.stringify(r, null, 2));
  } catch (e) {
    console.error('analyzeCode error', e.message);
  }

  console.log('\n--- findBug (synthetic trace) ---');
  const trace = `TypeError: Cannot read property 'foo' of undefined\n    at Object.<anonymous> (./backend/mcp/tools/refactor.js:10:15)`;
  try {
    const r = await findBug(trace);
    console.log(JSON.stringify(r, null, 2));
  } catch (e) {
    console.error('findBug error', e.message);
  }
}

run();
