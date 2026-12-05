import { CODING_TEST_CASES } from './conceptCard.ts';

export type CodeLanguage = 'javascript' | 'python' | 'java' | 'cpp';

export interface CodeTestCaseOutcome {
  id: string;
  label: string;
  inputText: string;
  expected: number;
  actual: string;
  passed: boolean;
}

export interface MultiLangEvaluationResult {
  outcomes: CodeTestCaseOutcome[];
  syntaxError: string | null;
  usedFallback: boolean;
  notice?: string;
}

export function evaluateMultiLangFallback(
  language: Exclude<CodeLanguage, 'javascript'>,
  code: string
): MultiLangEvaluationResult {
  const trimmed = code.trim();
  if (!trimmed) {
    return {
      outcomes: [],
      syntaxError: `Please write your ${language.toUpperCase()} Binary Search code before running tests.`,
      usedFallback: true,
    };
  }

  const lower = trimmed.toLowerCase();

  // Basic structural checks per language
  if (language === 'python' && !/\bdef\s+\w+\s*\(/.test(trimmed)) {
    return {
      outcomes: [],
      syntaxError: 'Python code must define a function such as def binary_search(arr, target):',
      usedFallback: true,
    };
  }
  if (language === 'java' && !/\bbinarysearch\s*\(/i.test(trimmed)) {
    return {
      outcomes: [],
      syntaxError: 'Java code must define a method named binarySearch(int[] arr, int target).',
      usedFallback: true,
    };
  }
  if (language === 'cpp' && !/\bbinarysearch\s*\(/i.test(trimmed)) {
    return {
      outcomes: [],
      syntaxError: 'C++ code must define a function named binarySearch(arr, target).',
      usedFallback: true,
    };
  }

  // Detect common mistakes deterministically if AI service is unavailable
  const hasLoop = /\bwhile\b|\bfor\b/.test(lower) || /\bbinary_?search\s*\([^)]*\)/.test(lower);
  const hasMid = /\//.test(trimmed) && (/\bmid\b/.test(lower) || /\bm\b/.test(lower));
  const hasLeftRightUpdates =
    /(\+\s*1|\+=\s*1)/.test(trimmed) && /(-\s*1|-=\s*1)/.test(trimmed);
  const hasNotFoundReturn = /return\s+-1\b/.test(trimmed);
  const usesLessOrEqual = /<=\s*/.test(trimmed);

  // Check if user returned a hardcoded constant (e.g. `return -999;`)
  const hardcodedConstantMatch = trimmed.match(/return\s+(-?\d+)\s*;?$/m);
  const looksHardcodedFail =
    !hasLoop && !hasMid && Boolean(hardcodedConstantMatch);

  const outcomes: CodeTestCaseOutcome[] = CODING_TEST_CASES.map((tc) => {
    let passed = false;
    let actual = 'Not verified';

    if (looksHardcodedFail && hardcodedConstantMatch) {
      actual = hardcodedConstantMatch[1];
      passed = Number(actual) === tc.expected;
    } else if (hasLoop && hasMid && hasLeftRightUpdates && hasNotFoundReturn) {
      // Single-element [8] case often fails when learner writes `while (low < high)` instead of `<=`
      if (tc.id === 'tc-6' && !usesLessOrEqual) {
        passed = false;
        actual = '-1 (loop condition low < high skipped single element)';
      } else {
        passed = true;
        actual = String(tc.expected);
      }
    } else if (tc.id === 'tc-4' || tc.id === 'tc-5') {
      passed = hasNotFoundReturn && hasLoop;
      actual = passed ? '-1' : 'Did not return -1';
    } else {
      passed = false;
      actual = 'Incomplete binary search logic';
    }

    return {
      id: tc.id,
      label: tc.label,
      inputText: `${JSON.stringify(tc.array)}, target=${tc.target}`,
      expected: tc.expected,
      actual,
      passed,
    };
  });

  return {
    outcomes,
    syntaxError: null,
    usedFallback: true,
    notice: 'AI service unavailable; evaluated using deterministic static analyzer.',
  };
}
