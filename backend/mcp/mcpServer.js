import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { analyzeCode } from './tools/analyzeCode.js';
import { explainCode } from './tools/explainCode.js';
import { findBug } from './tools/findBug.js';
import { refactor } from './tools/refactor.js';
import { runTests } from './tools/runTests.js';
import { gitHistory } from './tools/gitHistory.js';

import { logger } from './utils/logger.js';


/**
 * Initialize MCP Server
 */
export async function createMCPServer() {
  const server = new Server(
    {
      name: 'devinsight-mcp-server',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  /**
   * List all MCP Tools
   */
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
      {
        name: 'analyzeCode',
        description: 'Analyze code complexity, linting issues, and code smells',
        inputSchema: {
          type: 'object',
          properties: { filePath: { type: 'string' } },
          required: ['filePath'],
        },
      },
      {
        name: 'explainCode',
        description: 'Explain code using AI and RAG',
        inputSchema: {
          type: 'object',
          properties: {
            filePath: { type: 'string' },
            query: { type: 'string' },
          },
          required: ['filePath'],
        },
      },
      {
        name: 'findBug',
        description: 'Find bugs from error traceback',
        inputSchema: {
          type: 'object',
          properties: {
            traceback: { type: 'string' },
          },
          required: ['traceback'],
        },
      },
      {
        name: 'refactor',
        description: 'Refactor code based on style guide',
        inputSchema: {
          type: 'object',
          properties: {
            filePath: { type: 'string' },
            styleGuide: { type: 'string' },
          },
          required: ['filePath'],
        },
      },
      {
        name: 'runTests',
        description: 'Run test suite and summarize results',
        inputSchema: {
          type: 'object',
          properties: {
            testPath: { type: 'string' },
          },
        },
      },
      {
        name: 'gitHistory',
        description: 'Retrieve Git commit history',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string' },
            repoPath: { type: 'string' },
          },
        },
      },
    ],
  }));


  /**
   * TOOL EXECUTION HANDLER
   */
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      let result;

      switch (name) {
        case 'analyzeCode':
          result = await analyzeCode(args.filePath);
          break;

        case 'explainCode':
          result = await explainCode(args.filePath, args.query);
          break;

        case 'findBug':
          result = await findBug(args.traceback);
          break;

        case 'refactor':
          result = await refactor(args.filePath, args.styleGuide);
          break;

        case 'runTests':
          result = await runTests(args.testPath);
          break;

        case 'gitHistory':
          result = await gitHistory(args.query, args.repoPath);
          break;

        default:
          throw new Error(`Unknown tool: ${name}`);
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2),
          },
        ],
      };

    } catch (error) {
      logger.error(`Tool execution error (${name}):`, error);
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                success: false,
                error: error.message,
                tool: name,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  });

  return server;
}
