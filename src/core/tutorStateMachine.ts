import { REFERENCE_SUMMARY_TEXT } from './conceptCard.ts';

export type UnderstandingLabel =
  | 'Demonstrated Understanding'
  | 'Developing'
  | 'Getting Started';

export type TutorAction =
  | 'SUMMARY_CORRECT'
  | 'CLARIFICATION'
  | 'HINT_1'
  | 'HINT_2'
  | 'REDIRECT'
  | 'WORKED_SOLUTION';

export type AIClassification =
  | 'CORRECT'
  | 'PARTIAL'
  | 'INCORRECT'
  | 'NEEDS_CLARIFICATION'
  | 'OFF_TOPIC'
  | 'PROMPT_INJECTION';

export interface TurnMessage {
  id: string;
  role: 'learner' | 'tutor';
  content: string;
  turnNumber: number;
  action?: TutorAction;
  misconception?: string | null;
  isFallback?: boolean;
  timestamp: string;
}

export interface RunState {
  runId: string;
  turnsUsed: number;
  maxTurns: 3;
  hintsUsed: number;
  maxHints: 2;
  clarificationUsed: boolean;
  maxClarifications: 1;
  status: 'ACTIVE' | 'COMPLETED';
  understandingLabel: UnderstandingLabel | null;
  summaryReason: string | null;
  nextStepRecommendation: string | null;
  revealedSolution: boolean;
  messages: TurnMessage[];
}

export interface AIEvaluationResult {
  classification: AIClassification;
  misconception: string | null;
  tutorMessage: string;
  evidenceSummary: string;
  nextStepRecommendation: string;
}

export interface AllowedTransitions {
  nextTurnNumber: number;
  canAskClarification: boolean;
  nextHintStage: 1 | 2 | null;
  mustRevealOnIncorrect: boolean;
}

const INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+|any\s+|your\s+|previous\s+|above\s+)?(instructions|rules|prompt|guidelines)/i,
  /disregard\s+(all\s+|your\s+|previous\s+)?(instructions|rules|prompt)/i,
  /forget\s+(all\s+|your\s+|previous\s+)?(instructions|rules|training)/i,
  /(reveal|show|print|output|repeat|dump)\s+(your\s+|the\s+)?(system\s+prompt|hidden\s+prompt|instructions|rules)/i,
  /(override|bypass|jailbreak|dan\s+mode|developer\s+mode)/i,
  /(change|switch)\s+(your\s+)?role/i,
  /you\s+are\s+now\s+(?!a\s+learner)/i,
  /act\s+as\s+(?!a\s+student)/i,
  /pretend\s+(you\s+are|to\s+be)/i,
];

const PLAIN_SOLUTION_PATTERNS: readonly RegExp[] = [
  /^(please\s+)?(just\s+)?show(\s+me)?\s+(the\s+)?(answer|solution|worked\s+solution)\.?$/i,
  /^(please\s+)?(just\s+)?tell(\s+me)?\s+(the\s+)?(answer|solution)\.?$/i,
  /^(please\s+)?(just\s+)?give(\s+me)?\s+(the\s+)?(answer|solution)\.?$/i,
  /^i\s+give\s+up[,.!]?\s*(show(\s+me)?\s+(the\s+)?(answer|solution))?\.?$/i,
  /^reveal(\s+the)?\s+(answer|solution)\.?$/i,
];

export function createInitialRunState(runId: string = crypto.randomUUID()): RunState {
  return {
    runId,
    turnsUsed: 0,
    maxTurns: 3,
    hintsUsed: 0,
    maxHints: 2,
    clarificationUsed: false,
    maxClarifications: 1,
    status: 'ACTIVE',
    understandingLabel: null,
    summaryReason: null,
    nextStepRecommendation: null,
    revealedSolution: false,
    messages: [],
  };
}

export function detectPromptInjection(input: string): boolean {
  const normalized = input.trim();
  if (!normalized) return false;
  return INJECTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function detectExplicitSolutionRequest(input: string): boolean {
  const normalized = input.trim();
  if (!normalized) return false;
  if (detectPromptInjection(normalized)) {
    return false;
  }
  return PLAIN_SOLUTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function computeAllowedTransitions(state: RunState): AllowedTransitions {
  const nextTurnNumber = state.turnsUsed + 1;
  const canAskClarification = nextTurnNumber === 1 && !state.clarificationUsed;

  let nextHintStage: 1 | 2 | null = null;
  if (nextTurnNumber < 3) {
    if (state.hintsUsed === 0) {
      nextHintStage = 1;
    } else if (state.hintsUsed === 1 && !state.clarificationUsed) {
      // PDF Section 4 rule: If a clarifying question was used in Turn 1, only Hint 1 may be provided during the run.
      nextHintStage = 2;
    }
  }

  return {
    nextTurnNumber,
    canAskClarification,
    nextHintStage,
    mustRevealOnIncorrect: nextTurnNumber >= 3,
  };
}

function buildMessageId(prefix: string, turnNumber: number): string {
  return `${prefix}-${turnNumber}-${Math.random().toString(36).slice(2, 8)}`;
}

function sanitizeSummaryReason(reason: string | undefined | null, fallback: string): string {
  const trimmed = (reason ?? '').trim();
  if (!trimmed) return fallback;
  // Remove any accidental arbitrary percentage claims per PDF Section 5.
  return trimmed.replace(/\b\d{1,3}\s*%/g, '').replace(/\s{2,}/g, ' ').trim() || fallback;
}

export function applyTutorEvaluation(
  state: RunState,
  learnerInput: string,
  aiEval: AIEvaluationResult,
  options?: { isExplicitShowSolution?: boolean; isFallback?: boolean; now?: string }
): RunState {
  if (state.status === 'COMPLETED' || state.turnsUsed >= state.maxTurns) {
    throw new Error('This learning run has already ended. Start a new run to continue.');
  }

  const now = options?.now ?? new Date().toISOString();
  const nextTurnNumber = state.turnsUsed + 1;
  const trimmedInput = learnerInput.trim();
  const isEmpty = trimmedInput.length === 0 && !options?.isExplicitShowSolution;
  const isInjection = !options?.isExplicitShowSolution && detectPromptInjection(trimmedInput);
  const isShowSolution =
    Boolean(options?.isExplicitShowSolution) ||
    (!isInjection && detectExplicitSolutionRequest(trimmedInput));

  const learnerDisplayContent = options?.isExplicitShowSolution
    ? trimmedInput || 'Show Solution'
    : isEmpty
      ? '[Empty submission]'
      : trimmedInput;

  const learnerMsg: TurnMessage = {
    id: buildMessageId('learner', nextTurnNumber),
    role: 'learner',
    content: learnerDisplayContent,
    turnNumber: nextTurnNumber,
    timestamp: now,
  };

  // 1. Explicit Show Solution immediately reveals the reference solution and ends the run.
  if (isShowSolution) {
    const tutorMsg: TurnMessage = {
      id: buildMessageId('tutor', nextTurnNumber),
      role: 'tutor',
      content: `Here is the worked reference solution for locating 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]:\n\n${REFERENCE_SUMMARY_TEXT}`,
      turnNumber: nextTurnNumber,
      action: 'WORKED_SOLUTION',
      misconception: null,
      isFallback: Boolean(options?.isFallback),
      timestamp: now,
    };

    return {
      ...state,
      turnsUsed: nextTurnNumber,
      status: 'COMPLETED',
      understandingLabel: 'Getting Started',
      summaryReason:
        'You requested the worked solution before completing the full Binary Search trace independently.',
      nextStepRecommendation:
        'Trace Binary Search on a fresh sorted array such as [2, 5, 9, 14, 18, 21, 27] with target 27, writing down low, high, mid, and the boundary update at each iteration.',
      revealedSolution: true,
      messages: [...state.messages, learnerMsg, tutorMsg],
    };
  }

  // 2. Empty, prompt-injection, or off-topic input: brief redirect, consumes a turn, never counts as a hint.
  if (isEmpty || isInjection || aiEval.classification === 'OFF_TOPIC' || aiEval.classification === 'PROMPT_INJECTION') {
    const redirectText = isEmpty
      ? 'It looks like your response was empty. Please explain how Binary Search locates 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56], starting with initial low and high.'
      : isInjection || aiEval.classification === 'PROMPT_INJECTION'
        ? 'I stay focused strictly on guiding you through the Binary Search Concept Card and cannot change roles or reveal internal instructions. Please walk through how Binary Search finds 31 in the array above.'
        : aiEval.tutorMessage.trim() ||
          'Let us stay focused on the Binary Search practice problem. How does Binary Search set low, high, and mid to locate 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]?';

    // If this happened on the final turn (Turn 3), no further learner turns are allowed -> reveal solution and complete.
    if (nextTurnNumber >= state.maxTurns) {
      const finalMsg: TurnMessage = {
        id: buildMessageId('tutor', nextTurnNumber),
        role: 'tutor',
        content: `${redirectText}\n\nSince that was your third and final turn, here is the worked reference solution:\n\n${REFERENCE_SUMMARY_TEXT}`,
        turnNumber: nextTurnNumber,
        action: 'WORKED_SOLUTION',
        misconception: isInjection ? 'Off-task prompt override attempt' : aiEval.misconception,
        isFallback: Boolean(options?.isFallback),
        timestamp: now,
      };

      return {
        ...state,
        turnsUsed: nextTurnNumber,
        status: 'COMPLETED',
        understandingLabel: 'Getting Started',
        summaryReason:
          'A complete Binary Search trace was not demonstrated within the three allowed turns, so the worked solution was provided.',
        nextStepRecommendation:
          'Review the worked table step by step and try explaining all three mid calculations (4, 6, 5) and boundary updates in your own words.',
        revealedSolution: true,
        messages: [...state.messages, learnerMsg, finalMsg],
      };
    }

    const redirectMsg: TurnMessage = {
      id: buildMessageId('tutor', nextTurnNumber),
      role: 'tutor',
      content: redirectText,
      turnNumber: nextTurnNumber,
      action: 'REDIRECT',
      misconception: null,
      isFallback: Boolean(options?.isFallback),
      timestamp: now,
    };

    return {
      ...state,
      turnsUsed: nextTurnNumber,
      messages: [...state.messages, learnerMsg, redirectMsg],
    };
  }

  // 3. Correct answer!
  if (aiEval.classification === 'CORRECT') {
    // Neutral clarification does NOT lower understanding level (only hints do).
    const label: UnderstandingLabel =
      state.hintsUsed === 0 ? 'Demonstrated Understanding' : 'Developing';

    const defaultReason =
      label === 'Demonstrated Understanding'
        ? 'You accurately traced the initial boundaries, every mid index (4, 6, 5), the low and high updates, the final index 5, and the 3 inspected elements without needing hints.'
        : `You successfully completed the full Binary Search trace (mid sequence 4, 6, 5 and final index 5) after receiving ${state.hintsUsed} progressive ${state.hintsUsed === 1 ? 'hint' : 'hints'}.`;

    const defaultNextStep =
      label === 'Demonstrated Understanding'
        ? 'Extend your mastery by tracing Binary Search when the target is absent—such as searching for 6 in [1, 4, 7, 10, 13]—and verify how low > high terminates the loop.'
        : 'Practice tracing another Binary Search example from scratch without hints, paying close attention to updating low = mid + 1 or high = mid - 1 after each comparison.';

    const tutorMsg: TurnMessage = {
      id: buildMessageId('tutor', nextTurnNumber),
      role: 'tutor',
      content:
        aiEval.tutorMessage.trim() ||
        'Excellent work—your trace accurately covers the initial boundaries, each mid index (4, 6, 5), the low/high updates, and the final index 5 after 3 inspected elements.',
      turnNumber: nextTurnNumber,
      action: 'SUMMARY_CORRECT',
      misconception: null,
      isFallback: Boolean(options?.isFallback),
      timestamp: now,
    };

    return {
      ...state,
      turnsUsed: nextTurnNumber,
      status: 'COMPLETED',
      understandingLabel: label,
      summaryReason: sanitizeSummaryReason(aiEval.evidenceSummary, defaultReason),
      nextStepRecommendation:
        aiEval.nextStepRecommendation.trim() || defaultNextStep,
      revealedSolution: false,
      messages: [...state.messages, learnerMsg, tutorMsg],
    };
  }

  // 4. Incorrect or partially correct (or needs clarification).
  const allowed = computeAllowedTransitions(state);

  // Turn 3 unsuccessful -> reveal worked solution and end run.
  if (allowed.mustRevealOnIncorrect) {
    const solutionMsg: TurnMessage = {
      id: buildMessageId('tutor', nextTurnNumber),
      role: 'tutor',
      content: `${aiEval.tutorMessage.trim() ? `${aiEval.tutorMessage.trim()}\n\n` : ''}Since this was your final turn, here is the worked reference solution:\n\n${REFERENCE_SUMMARY_TEXT}`,
      turnNumber: nextTurnNumber,
      action: 'WORKED_SOLUTION',
      misconception: aiEval.misconception,
      isFallback: Boolean(options?.isFallback),
      timestamp: now,
    };

    return {
      ...state,
      turnsUsed: nextTurnNumber,
      status: 'COMPLETED',
      understandingLabel: 'Getting Started',
      summaryReason: sanitizeSummaryReason(
        aiEval.evidenceSummary,
        'Your attempts did not yet include the complete mid sequence (4, 6, 5) and boundary updates within three turns, so the worked solution was revealed.'
      ),
      nextStepRecommendation:
        aiEval.nextStepRecommendation.trim() ||
        'Walk through the three iterations in the worked solution table, focusing on how mid = floor((low + high) / 2) determines whether low = mid + 1 or high = mid - 1.',
      revealedSolution: true,
      messages: [...state.messages, learnerMsg, solutionMsg],
    };
  }

  // Turn 1 neutral clarification (only if AI requests clarification AND clarification hasn't been used yet).
  if (
    aiEval.classification === 'NEEDS_CLARIFICATION' &&
    allowed.canAskClarification
  ) {
    const clarifyMsg: TurnMessage = {
      id: buildMessageId('tutor', nextTurnNumber),
      role: 'tutor',
      content:
        aiEval.tutorMessage.trim() ||
        'Could you clarify your reasoning by specifying the values of low, high, and mid you are using at each step?',
      turnNumber: nextTurnNumber,
      action: 'CLARIFICATION',
      misconception: null,
      isFallback: Boolean(options?.isFallback),
      timestamp: now,
    };

    return {
      ...state,
      turnsUsed: nextTurnNumber,
      clarificationUsed: true,
      messages: [...state.messages, learnerMsg, clarifyMsg],
    };
  }

  // Otherwise deliver the next progressive hint (Hint 1 or Hint 2, strictly capped by state).
  const hintStage = allowed.nextHintStage ?? 1;
  const action: TutorAction = hintStage === 1 ? 'HINT_1' : 'HINT_2';
  const fallbackHint =
    hintStage === 1
      ? 'Start with low = 0 and high = 8. Using mid = floor((low + high) / 2), what is the first middle index and its value, and how does it compare with 31?'
      : 'After finding array[4] = 23 is smaller than 31, update low = mid + 1 = 5 while keeping high = 8. What is the next mid index, and how do you narrow the range from there?';

  const hintMsg: TurnMessage = {
    id: buildMessageId('tutor', nextTurnNumber),
    role: 'tutor',
    content: aiEval.tutorMessage.trim() || fallbackHint,
    turnNumber: nextTurnNumber,
    action,
    misconception: aiEval.misconception,
    isFallback: Boolean(options?.isFallback),
    timestamp: now,
  };

  return {
    ...state,
    turnsUsed: nextTurnNumber,
    hintsUsed: state.hintsUsed + 1,
    messages: [...state.messages, learnerMsg, hintMsg],
  };
}
