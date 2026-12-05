import type { TutorAction } from './tutorStateMachine';

export type BackdropMood =
  | { type: 'neutral' }
  | { type: 'green'; opacity: number }
  | { type: 'sad-red' };

export function computeGreenWashOpacity(passed: number, total: number): number {
  if (total <= 0 || passed <= 0) return 0;
  const clamped = Math.min(Math.max(passed, 0), total);
  // Scales linearly so 2 of 6 passing test cases equals 0.10 (10% green) and 6 of 6 equals 0.30 (30% green).
  return Number(((clamped / total) * 0.3).toFixed(4));
}

export function computePassPercentage(passed: number, total: number): number {
  if (total <= 0 || passed <= 0) return 0;
  const clamped = Math.min(Math.max(passed, 0), total);
  return Math.round((clamped / total) * 100);
}

export function isAllTestsPassed(passed: number, total: number): boolean {
  return total > 0 && passed === total;
}

export function computeCodeLabMood(
  passedCount: number,
  totalCount: number,
  hasRun: boolean,
  hasError: boolean
): BackdropMood {
  if (hasError) {
    return { type: 'sad-red' };
  }
  if (!hasRun) {
    return { type: 'neutral' };
  }
  if (totalCount <= 0 || passedCount < totalCount) {
    return { type: 'sad-red' };
  }
  return {
    type: 'green',
    opacity: computeGreenWashOpacity(passedCount, totalCount),
  };
}

export function computeTutorMood(
  lastTutorAction?: TutorAction,
  hasError?: boolean
): BackdropMood {
  if (hasError) {
    return { type: 'sad-red' };
  }
  if (lastTutorAction === 'SUMMARY_CORRECT') {
    return { type: 'green', opacity: 0.24 };
  }
  if (
    lastTutorAction === 'HINT_1' ||
    lastTutorAction === 'HINT_2' ||
    lastTutorAction === 'REDIRECT' ||
    lastTutorAction === 'WORKED_SOLUTION'
  ) {
    return { type: 'sad-red' };
  }
  return { type: 'neutral' };
}

export function computeTracerMood(
  found: boolean | null,
  hasInteracted: boolean,
  hasError: boolean
): BackdropMood {
  if (hasError) {
    return { type: 'sad-red' };
  }
  if (!hasInteracted || found === null) {
    return { type: 'neutral' };
  }
  return found ? { type: 'green', opacity: 0.22 } : { type: 'sad-red' };
}
