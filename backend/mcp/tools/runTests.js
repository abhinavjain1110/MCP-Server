// import { exec } from 'child_process';
// import { promisify } from 'util';
// import { callAI } from '../utils/ai.js';
// import { logger } from '../utils/logger.js';
// import path from 'path';

// const execAsync = promisify(exec);

// /**
//  * Run tests and summarize results
//  */
// export async function runTests(testPath = null, options = {}) {
//   try {
//     const testCommand = testPath 
//       ? `npx jest ${testPath} --json`
//       : 'npx jest --json';
    
//     logger.info(`Running tests: ${testCommand}`);
    
//     let testOutput;
//     try {
//       const { stdout, stderr } = await execAsync(testCommand, {
//         cwd: options.cwd || process.cwd(),
//         timeout: 60000 // 60 second timeout
//       });
//       testOutput = stdout || stderr;
//     } catch (error) {
//       // Jest returns non-zero exit code on test failures, but still outputs JSON
//       testOutput = error.stdout || error.stderr || error.message;
//     }
    
//     // Parse Jest JSON output
//     let testResults;
//     try {
//       testResults = JSON.parse(testOutput);
//     } catch (parseError) {
//       // If JSON parsing fails, try to extract summary
//       logger.warn('Failed to parse Jest JSON output, using raw output');
//       return {
//         success: false,
//         summary: {
//           total: 0,
//           passed: 0,
//           failed: 0,
//           skipped: 0
//         },
//         raw: testOutput,
//         error: 'Could not parse test results'
//       };
//     }
    
//     // Extract test summary
//     const summary = {
//       total: testResults.numTotalTests || 0,
//       passed: testResults.numPassedTests || 0,
//       failed: testResults.numFailedTests || 0,
//       skipped: testResults.numPendingTests || 0,
//       duration: testResults.startTime ? 
//         (Date.now() - testResults.startTime) / 1000 : 0
//     };
    
//     // Extract failed tests
//     const failures = [];
//     if (testResults.testResults) {
//       for (const testFile of testResults.testResults) {
//         if (testFile.status === 'failed') {
//           for (const assertion of testFile.assertionResults || []) {
//             if (assertion.status === 'failed') {
//               failures.push({
//                 file: testFile.name,
//                 test: assertion.title,
//                 message: assertion.failureMessages?.[0] || 'Test failed',
//                 duration: assertion.duration
//               });
//             }
//           }
//         }
//       }
//     }
    
//     // Generate AI summary
//     let aiSummary = null;
//     if (failures.length > 0) {
//       const failureSummary = failures.map(f => 
//         `- ${f.test} in ${path.basename(f.file)}: ${f.message.substring(0, 200)}`
//       ).join('\n');
      
//       const prompt = `Summarize these test failures and provide actionable insights:

// Test Summary:
// - Total: ${summary.total}
// - Passed: ${summary.passed}
// - Failed: ${summary.failed}
// - Skipped: ${summary.skipped}

// Failures:
// ${failureSummary}

// Provide:
// 1. Common patterns in failures
// 2. Likely root causes
// 3. Suggested fixes
// 4. Priority order for addressing issues

// Format in clear markdown.`;

//       try {
//         aiSummary = await callAI(prompt);
//       } catch (error) {
//         logger.warn('AI summary generation failed:', error);
//       }
//     }
    
//     return {
//       success: summary.failed === 0,
//       summary,
//       failures: failures.slice(0, 20), // Limit to 20 failures
//       passed: summary.passed,
//       failed: summary.failed,
//       aiSummary,
//       raw: testResults
//     };
//   } catch (error) {
//     logger.error('Error running tests:', error);
//     return {
//       success: false,
//       error: error.message,
//       summary: {
//         total: 0,
//         passed: 0,
//         failed: 0,
//         skipped: 0
//       }
//     };
//   }
// }

import { exec } from 'child_process';
import { promisify } from 'util';
import { callAI } from '../utils/ai.js';
import { logger } from '../utils/logger.js';
import path from 'path';

const execAsync = promisify(exec);

/**
 * Run tests and summarize results
 */
export async function runTests(testPath = null, options = {}) {
  try {
    const testCommand = testPath
      ? `npx jest ${testPath} --json`
      : 'npx jest --json';

    logger.info(`Running tests: ${testCommand}`);

    let testOutput;
    try {
      const { stdout, stderr } = await execAsync(testCommand, {
        cwd: options.cwd || process.cwd(),
        timeout: 60000, // 60 seconds
        maxBuffer: 1024 * 500 // handle large outputs safely
      });
      testOutput = stdout || stderr;
    } catch (error) {
      // Jest uses non-zero exit code for test failures, not only runtime errors
      testOutput = error.stdout || error.stderr || error.message;
    }

    // 🧹 Clean output: strip noise, extract only valid JSON blocks
    let cleanOutput = testOutput
      .split('\n')
      .filter(line => line.trim().startsWith('{') || line.trim().startsWith('['))
      .join('');

    // Handle trailing commas or color codes
    cleanOutput = cleanOutput.replace(/\x1b\[[0-9;]*m/g, ''); // remove ANSI color codes

    let testResults;
    try {
      testResults = JSON.parse(cleanOutput);
    } catch (parseError) {
      logger.warn('⚠️ Failed to parse Jest JSON output, returning raw text.');
      return {
        success: false,
        summary: {
          total: 0,
          passed: 0,
          failed: 0,
          skipped: 0
        },
        raw: testOutput,
        error: 'Could not parse test results (non-JSON Jest output)'
      };
    }

    // 🧩 Extract test summary
    const summary = {
      total: testResults.numTotalTests || 0,
      passed: testResults.numPassedTests || 0,
      failed: testResults.numFailedTests || 0,
      skipped: testResults.numPendingTests || 0,
      duration: testResults.startTime
        ? (Date.now() - testResults.startTime) / 1000
        : 0
    };

    // 🧩 Extract detailed failures
    const failures = [];
    if (testResults.testResults) {
      for (const testFile of testResults.testResults) {
        for (const assertion of testFile.assertionResults || []) {
          if (assertion.status === 'failed') {
            failures.push({
              file: testFile.name,
              test: assertion.title,
              message: assertion.failureMessages?.[0]?.slice(0, 500) || 'Test failed',
              duration: assertion.duration
            });
          }
        }
      }
    }

    // 🧠 Generate AI summary (optional)
    let aiSummary = null;
    if (failures.length > 0) {
      const failureSummary = failures.map(f =>
        `- **${f.test}** in \`${path.basename(f.file)}\`:\n${f.message}`
      ).join('\n');

      const prompt = `
You are an expert code analyst. Review the following Jest test failures and summarize insights.

### Test Summary
- Total: ${summary.total}
- Passed: ${summary.passed}
- Failed: ${summary.failed}
- Skipped: ${summary.skipped}

### Failures
${failureSummary}

Please provide:
1. Key issues identified
2. Common causes or patterns
3. Recommended fixes
4. Severity-based priority list
Format the output in **clear, structured markdown**.
`;

      try {
        aiSummary = await callAI(prompt);
      } catch (error) {
        logger.warn('AI summary generation failed:', error);
      }
    }

    const testSuccess = summary.failed === 0;
    
    // Generate human-readable explanation
    let explanation = `Test execution completed:

**Summary:**
- Total tests: ${summary.total}
- Passed: ${summary.passed}
- Failed: ${summary.failed}
- Skipped: ${summary.skipped}
- Duration: ${summary.duration ? summary.duration.toFixed(2) + 's' : 'N/A'}

${testSuccess ? '✅ All tests passed!' : `❌ ${summary.failed} test(s) failed.`}`;

    if (failures.length > 0) {
      explanation += `\n\n**Failures:**\n${failures.slice(0, 5).map(f => `- ${f.test} in ${path.basename(f.file)}: ${f.message.substring(0, 100)}`).join('\n')}`;
      if (failures.length > 5) {
        explanation += `\n... and ${failures.length - 5} more failure(s).`;
      }
    }
    
    if (aiSummary) {
      explanation += `\n\n**AI Analysis:**\n${aiSummary}`;
    }
    
    return {
      success: testSuccess,
      tool: 'runTests',
      explanation,
      summary,
      failures: failures.slice(0, 20),
      aiSummary,
      raw: testResults
    };

  } catch (error) {
    logger.error('Error running tests:', error);
    return {
      success: false,
      tool: 'runTests',
      error: error.message || 'Failed to run tests',
      message: `Failed to run tests: ${error.message || 'Unknown error'}`,
      explanation: `Test execution failed: ${error.message || 'Unknown error'}`,
      summary: {
        total: 0,
        passed: 0,
        failed: 0,
        skipped: 0
      },
      failures: [],
      aiSummary: null,
      raw: null
    };
  }
}



