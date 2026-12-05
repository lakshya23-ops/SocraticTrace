export interface TraceIteration {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  midValue: number;
  comparison: 'EQUAL' | 'TARGET_GREATER' | 'TARGET_SMALLER';
  decision: string;
  nextLow: number;
  nextHigh: number;
}

export interface BinarySearchTraceResult {
  array: number[];
  target: number;
  steps: TraceIteration[];
  foundIndex: number;
  inspectedCount: number;
  found: boolean;
}

export interface CodingTestCase {
  id: string;
  array: number[];
  target: number;
  expected: number;
  label: string;
}

export const PRACTICE_ARRAY: readonly number[] = [3, 8, 12, 17, 23, 31, 38, 42, 56];
export const PRACTICE_TARGET = 31;

export const LEARNING_OBJECTIVE =
  'By the end of the learning interaction, the learner should be able to explain how Binary Search works on a sorted array, trace the changes to its search boundaries, and identify the position of a target element.';

export const ALGORITHM_STEPS: readonly string[] = [
  'Initialise low to the first index (0) and high to the last index (length - 1).',
  'Calculate the middle index: mid = floor((low + high) / 2).',
  'Compare array[mid] with the target: if equal, the element is found.',
  'If array[mid] is smaller than the target, continue searching the right half by updating low = mid + 1.',
  'If array[mid] is greater than the target, continue searching the left half by updating high = mid - 1.',
  'Repeat while low <= high. If low > high, the target is not present.',
];

export const IMPORTANT_POINTS: readonly string[] = [
  'The input must be sorted in ascending order.',
  'Array indexing starts from zero.',
  'Each iteration eliminates approximately half of the remaining search range.',
  'Time complexity: O(log n).',
  'Auxiliary space for the iterative approach: O(1).',
  'All elements in the Concept Card array are assumed to be distinct.',
];

export const TASK_REQUIREMENTS: readonly string[] = [
  'The initial values of low and high.',
  'The mid index and corresponding array element in every iteration.',
  'How low or high changes after each comparison.',
  'The final index at which the target is found.',
  'The number of middle elements inspected.',
];

export const EVALUATION_CHECKPOINTS: readonly string[] = [
  'Why Binary Search requires sorted input.',
  'How the middle index is calculated.',
  'Why one half of the search range can be discarded.',
  'How low and high are updated.',
  'Why the algorithm terminates when the target is found or the search range becomes invalid.',
];

export const REFERENCE_STEPS: readonly TraceIteration[] = [
  {
    iteration: 1,
    low: 0,
    high: 8,
    mid: 4,
    midValue: 23,
    comparison: 'TARGET_GREATER',
    decision: '31 is greater than 23. Set low = 5',
    nextLow: 5,
    nextHigh: 8,
  },
  {
    iteration: 2,
    low: 5,
    high: 8,
    mid: 6,
    midValue: 38,
    comparison: 'TARGET_SMALLER',
    decision: '31 is smaller than 38. Set high = 5',
    nextLow: 5,
    nextHigh: 5,
  },
  {
    iteration: 3,
    low: 5,
    high: 5,
    mid: 5,
    midValue: 31,
    comparison: 'EQUAL',
    decision: 'Target found at index 5',
    nextLow: 5,
    nextHigh: 5,
  },
];

export const REFERENCE_SUMMARY_TEXT =
  'Initialise low = 0 and high = 8. Iteration 1: mid = floor((0 + 8) / 2) = 4, array[4] = 23; since 31 > 23, discard the left half and set low = 5. Iteration 2: mid = floor((5 + 8) / 2) = 6, array[6] = 38; since 31 < 38, discard the right half and set high = 5. Iteration 3: mid = floor((5 + 5) / 2) = 5, array[5] = 31, which matches the target. Final result: target 31 is found at index 5 after inspecting 3 middle elements.';

export const CODING_TEST_CASES: readonly CodingTestCase[] = [
  {
    id: 'tc-1',
    array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
    target: 31,
    expected: 5,
    label: 'Practice problem target in upper half',
  },
  {
    id: 'tc-2',
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 2,
    expected: 0,
    label: 'Target at first index (boundary)',
  },
  {
    id: 'tc-3',
    array: [2, 5, 9, 14, 18, 21, 27],
    target: 27,
    expected: 6,
    label: 'Target at last index (boundary)',
  },
  {
    id: 'tc-4',
    array: [1, 4, 7, 10, 13],
    target: 6,
    expected: -1,
    label: 'Absent target returns -1',
  },
  {
    id: 'tc-5',
    array: [],
    target: 9,
    expected: -1,
    label: 'Empty array returns -1',
  },
  {
    id: 'tc-6',
    array: [8],
    target: 8,
    expected: 0,
    label: 'Single-element match',
  },
];

export function traceBinarySearch(array: readonly number[], target: number): BinarySearchTraceResult {
  const steps: TraceIteration[] = [];
  let low = 0;
  let high = array.length - 1;
  let foundIndex = -1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const midValue = array[mid];

    if (midValue === target) {
      steps.push({
        iteration: steps.length + 1,
        low,
        high,
        mid,
        midValue,
        comparison: 'EQUAL',
        decision: `Target ${target} found at index ${mid}`,
        nextLow: low,
        nextHigh: high,
      });
      foundIndex = mid;
      break;
    }

    if (midValue < target) {
      const nextLow = mid + 1;
      steps.push({
        iteration: steps.length + 1,
        low,
        high,
        mid,
        midValue,
        comparison: 'TARGET_GREATER',
        decision: `${target} is greater than ${midValue}. Set low = ${nextLow}`,
        nextLow,
        nextHigh: high,
      });
      low = nextLow;
    } else {
      const nextHigh = mid - 1;
      steps.push({
        iteration: steps.length + 1,
        low,
        high,
        mid,
        midValue,
        comparison: 'TARGET_SMALLER',
        decision: `${target} is smaller than ${midValue}. Set high = ${nextHigh}`,
        nextLow: low,
        nextHigh,
      });
      high = nextHigh;
    }
  }

  return {
    array: [...array],
    target,
    steps,
    foundIndex,
    inspectedCount: steps.length,
    found: foundIndex !== -1,
  };
}

export const CONCEPT_CARD_GROUND_TRUTH = `
CONCEPT CARD — BINARY SEARCH (SOLE SOURCE OF TRUTH)

Learning Objective:
${LEARNING_OBJECTIVE}

Algorithm Rules (Ascending Sorted Array, Zero-Based Indexing):
1. Initialise low = 0 and high = length - 1.
2. Calculate middle index: mid = floor((low + high) / 2).
3. Compare array[mid] with target:
   - If array[mid] == target: target is found.
   - If array[mid] < target: search right half by setting low = mid + 1.
   - If array[mid] > target: search left half by setting high = mid - 1.
4. Repeat while low <= high.
5. If low > high, target is not present.

Important Points:
- Input must be sorted in ascending order.
- Array indexing starts from zero.
- Each iteration eliminates approximately half of the remaining search range.
- Time complexity: O(log n). Auxiliary space (iterative): O(1).
- All array elements are distinct.

Practice Problem:
Array: [3, 8, 12, 17, 23, 31, 38, 42, 56] (indices 0 to 8)
Target: 31

Expected Reference Answer:
- Initial: low = 0, high = 8
- Iteration 1: low = 0, high = 8, mid = 4, array[4] = 23. 31 > 23, so set low = 5.
- Iteration 2: low = 5, high = 8, mid = 6, array[6] = 38. 31 < 38, so set high = 5.
- Iteration 3: low = 5, high = 5, mid = 5, array[5] = 31. Target found!
- Final result: Found at index 5. Middle elements inspected: 3. Search successful: Yes.

Acceptance Criteria:
An answer is fully correct ONLY when it gives the mid sequence 4, 6, 5, the correct low/high updates (low=5 then high=5, starting from low=0, high=8), the final index 5, and 3 middle elements inspected (equivalent prose or tables accepted).
If an answer only gives part of the trace (for example, stopping after the first mid=4 or omitting low/high updates or missing remaining iterations or missing inspected count), it is PARTIALLY CORRECT and must be treated as incorrect for flow purposes, with a hint targeting the missing part without revealing the final answer.
`.trim();
