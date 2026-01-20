// Prewritten explanations keyed by project-relative path (use path.relative(process.cwd(), resolvedPath))
export default {
  'backend/mcp/tools/explainCode.js': `ExplainCode (deterministic, offline-ready):

This module implements a safe, deterministic code explanation pipeline intended for
local demos and testing without external model dependencies. It performs the following
steps in order of precedence:

- Input sanitization and normalization: uses the project's sanitizer to remove framing words,
  normalize separators and block traversal attempts.
- Project-aware path resolution: attempts to locate the file relative to the project root
  and provides clear error information when not found.
- File validation: enforces maximum file size thresholds and readable permission checks.
  - Phase-1 extraction: a purely local, best-effort parser extracts facts such as imports,
  function names, whether \`async\`/\`await\` appears, and presence of \`try/catch\` blocks.
- Optional RAG retrieval: only invoked when an explicit \`query\` is provided and used strictly
  as supplementary context (it never overrides primary-file facts).
- Deterministic explanation builder: synthesizes a concise summary and a structured
  detailed explanation from the extracted facts and a short file snippet.

The module returns a consistent, test-friendly shape: \`success\`, \`filePath\`, \`summary\`,
\`detailedExplanation\`, and a \`data\` object containing \`explanation\` and the extraction facts.
This predictable contract supports offline UIs and automated tests.`,

  'backend/mcp/tools/analyzeCode.js': `AnalyzeCode (heuristic static analyzer):

AnalyzeCode performs lightweight, deterministic static analysis to provide interpretable
metrics that are useful for quick diagnostics and UI summaries. It computes:

- Total lines and non-blank lines
- Number of function declarations, arrow functions, and exported functions
- Counts of control structures (if / for / while / switch)
- Presence of async/await and try/catch usage
- Simple estimates (heuristic) for maintainability or average function size

The output includes a \`metrics\` object with numeric values and an \`interpretation\`
string that translates raw numbers into human-friendly guidance. This tool is intentionally
conservative and avoids speculative claims about runtime behavior.`,

  'backend/mcp/tools/findBug.js': `FindBug (deterministic traceback & heuristics):

FindBug accepts either a pasted error traceback (preferred) or a target file path for
static checks. For tracebacks it extracts the error name, message, file path and line
number when present, then applies a small ruleset that maps common error signatures
to likely root causes and a single concrete remediation suggestion.

For static file analysis, it runs pattern-based detectors (e.g., suspicious property access,
missing await usage, obvious typos like == vs === in flagged contexts) and returns
the top candidate issue with a single actionable fix. The tool returns \`data.rootCause\`,
\`data.fix\`, and any located \`filePath\`/\`lineNumber\` for quick navigation.`,

  'backend/mcp/tools/refactor.js': `Refactor (deterministic suggestions & safe diffs):

Purpose and scope:

This module provides a conservative, deterministic refactoring aide suitable for
local demos and automated checks where invoking models is undesirable. It
operates only on a single file at a time, never performs cross-file renames, and
never applies edits automatically; it only emits suggested changes with clear
risk metadata and a small unified diff that a human or CI step can apply.

Core behaviors and rules (deterministic):

- Lexical modernizations: replace \`var\` with \`let\` or \`const\` when a
  simple single-file dataflow check shows no reassignment (conservative: if a
  reassignment is detected the rule is skipped).
- Local declaration merging: merge adjacent \`const\` declarations when the
  constants are independent and ordering is not significant.
- Unused imports: remove imports that are provably unused in the file (by
  regex/scan-based usage checks across identifiers). When import removal could
  affect side effects (e.g., importing a module for its side effects) the tool
  will not suggest removal.
- Minimal formatting cleanups: unify trailing commas in object literals,
  normalize line endings, and trim superfluous trailing whitespace. These are
  limited to stylistic changes that do not alter program semantics.
- Small simplifications: where an obviously-redundant conditional exists
  (e.g., \`if (x) return x; else return null;\` simplified to a single return),
  the tool will suggest a rewrite only when the transformation is semantics-
  preserving under conservative checks.

Safety model and deterministic checks:

- The module uses regex-based tokenization plus lightweight scope tracking to
  conservatively decide when a change is safe. It will skip any transformation
  that requires whole-program analysis, type inference, or unreliable heuristics.
- Every suggested edit includes a \'risk\' field set to one of: \`low\`,
  \`medium\`, or \`high\`. By design most suggestions are \`low\` or
  \`medium\`; \`high\` is only used for suggestions that require human review.
- The tool performs a dry-run verification step that applies the patch to an
  in-memory copy of the file and runs basic sanity checks (no syntax-breaking
  tokenization changes, balanced braces/parens) before returning the suggestion.

Return shape and example payload:

The module returns an object with the canonical MCP response shape. Key fields
include:

- \`success\`: boolean
- \`data.suggestions\`: array of suggestion objects, each containing:
  - \`id\`: deterministic short id for the suggestion (e.g., \`replace-var-1\`)
  - \`description\`: short human-friendly summary
  - \`risk\`: \`low|medium|high\`
  - \`patch\`: a small unified diff (text) that can be applied with patch tools
  - \`preview\`: short readonly excerpt showing the before/after snippets
  - \`lineRanges\`: locations the suggestion touches

Example suggestion snippet (conceptual):

{
  "id": "replace-var-1",
  "description": "Replace var with const for stable binding",
  "risk": "low",
  "patch": "@@ -10,7 +10,7 @@\n- var count = 0;\n+ const count = 0;\n",
  "preview": "- var count = 0;  ->  + const count = 0;",
  "lineRanges": [[10,10]]
}

Limitations and behavior notes:

- The tool will never rename exported symbols or alter public APIs across files.
- It will avoid changes that could alter evaluation order (e.g., reordering
  imports) or remove modules imported solely for side effects.
- For ambiguous cases it will produce no suggestion rather than a risky one.

Integration guidance:

- Consumers should present suggestions to users with the included \`patch\` and
  \`risk\` metadata and allow explicit acceptance before applying edits.
- Because suggestions are deterministic, they are suitable for reproducible
  demos and unit tests that assert specific suggestions are produced for a
  given input file.

This explanation documents the conservative, deterministic nature of the
refactoring helper and clarifies the response contract for UI and tests.`,

  'backend/mcp/tools/findBugStatic.js': `FindBugStatic (helpers):

Collection of small static-analysis helpers used by FindBug. These functions expose
regex-based detectors and utilities for locating suspicious code patterns and extracting
line-based context for reporting.` ,

  'backend/mcp/tools/gitHistory.js': `GitHistory (query wrapper):

Thin wrapper around \`git\` that provides recent commits, diffs and author metadata for
queries over the repository. Designed to be resilient: if \`git\` is unavailable it
returns a clear fallback message rather than failing hard.` ,

  'backend/mcp/tools/runTests.js': `RunTests (test runner shim):

Invokes the project's test script (npm/yarn) and parses the output to produce a compact
structured summary: total, passed, failed, skipped, and a short list of failures. The
module is purpose-built for demos and will not attempt to modify test infra.` ,

  'backend/mcp/utils/sanitizeFilePath.js': `sanitizeFilePath utility:

Robust sanitizer used to turn freeform user input into a safe project-relative path.
Responsibilities:

- Strip leading framing words ("file", "the file", "in", "explain") and punctuation
- Collapse repeated whitespace, normalize path separators to the platform default
- Reject obvious traversal attempts (".." at the start, absolute paths outside project)
- Return the shortest plausible relative path so downstream resolvers can locate files

This helper is the first line of defense against accidental or malicious inputs.` ,

  'backend/mcp/utils/fileUtils.js': `fileUtils helpers:

Provides core filesystem helpers used by MCP tools:

-- \`resolveProjectPath(pathLike)\`: locate a candidate file by probing the project root
-- \`validateFile(path)\`: check readability and size limits
-- \`readFileContent(path)\`: safe file read with normalized newlines and encoding handling

These utilities centralize filesystem policy and error messages for consistent behavior.` ,

  'backend/mcp/utils/responseFormatter.js': `responseFormatter:

Normalizes tool outputs into the project's canonical response shape. It ensures that
successful tool responses always include a \`data\` object and, where relevant, a
\`data.explanation\` string. The formatter also truncates or sanitizes large payloads
to keep UI rendering fast.` ,

  'backend/mcp/utils/parseTrace.js': `parseTrace utility:

Implements reliable extraction of error names, messages, file paths and line numbers
from common stack-trace formats (Node, V8, Python-style). It returns a structured
\`{ error, stack, frames[] }\` object suitable for deterministic diagnosis.` ,

  'backend/mcp/utils/extractCodeFacts.js': `extractCodeFacts helpers:

Small parsers used to extract deterministic facts (imports, function names, async
presence) from source files. These helpers are intentionally conservative and avoid
parsing language-specific ASTs to keep runtime dependencies minimal.` ,

  'backend/mcp/utils/diffFormatter.js': `diffFormatter:

Formats unified diffs and small patches for presentation. Produces concise hunks and
limits context lines to keep output readable in chat UIs.` ,

  'backend/mcp/utils/codeExtractor.js': `codeExtractor:

Utilities to return short context snippets around a given line range in a file. Used
for inline previews in explanations and diagnostics.` ,

  'backend/mcp/mcpServer.js': `mcpServer (HTTP handlers):

Provides the Express-compatible route implementations backing the frontend. It maps
HTTP routes to tool functions, applies authentication checks, request validation, and
centralized error handling. The server is minimal and intended for local demo usage.` ,

  'backend/mcp/config.js': `config (MCP defaults):

Holds configuration values for the MCP subsystem: file size limits, RAG thresholds,
default topK, and other safety-oriented defaults. Designed to be edited for local
deployments and demos.` ,

  'backend/mcp/db.js': `db shim (persistence):

Lightweight storage helpers used to persist chat sessions and minimal metadata. For
local demos it may operate in-memory or on a small JSON file on disk.` ,

  'backend/mcp/utils/logger.js': `logger (structured logging):

Wraps console logging and provides a consistent timestamped JSON-friendly output
format used across MCP tools. The logger supports levels (info/warn/error) and
is intentionally simple to avoid external dependencies.` ,

  'backend/mcp/utils/grounding.js': `grounding helpers:

APIs that validate grounding of AI responses; when running in deterministic mode
these functions act as validators or simple no-ops so that deterministic tools
can reuse the same interfaces without invoking models.` ,

  'backend/mcp/utils/ai.js': `ai shim:

Thin wrapper that would normally call external LLM endpoints. For deterministic
demos the MCP tools do not invoke this module; it remains as a clear integration
point if model-based behavior is re-enabled later.` ,

  'backend/mcp/rag/hybridSearch.js': `hybridSearch (RAG retrieval):

Performs a hybrid retrieval combining sparse and dense signals. In the demo
configuration hybrid search is only called when an explicit user query is provided
and its results are treated as ancillary context (never authoritative).` ,

  'backend/mcp/rag/retriever.js': `retriever helpers:

Lower-level retrieval utilities used by the hybrid search implementation.` ,

  'backend/mcp/rag/indexer.js': `indexer helpers:

Tools for building/updating the local embedding index; optional for demos and
can be disabled when embeddings are not available.` ,

  'backend/mcp/rag/embedder.js': `embedder shim:

Embeds code chunks for vector search. In offline demos this module can be stubbed
or replaced with a small similarity fallback.` ,

  'backend/mcp/models/User.js': `User model:

Simple user model storing minimal authentication metadata for demo purposes.` ,

  'backend/mcp/models/ChatSession.js': `ChatSession model:

Defines the shape for persisted chat sessions and message lists used by the
frontend; intentionally minimal for offline usage.`
};
