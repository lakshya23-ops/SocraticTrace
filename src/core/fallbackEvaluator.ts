import type {
  AIEvaluationResult,
  AllowedTransitions,
} from './tutorStateMachine.ts';
import { detectPromptInjection } from './tutorStateMachine.ts';

/**
 * Rule-based fallback evaluator used ONLY when the Generative AI provider
 * is temporarily unavailable or fails due to a service/quota error (PDF §7).
 * Never used as the primary tutoring engine when Gemini is available.
 */
export function evaluateWithFallback(
  learnerInput: string,
  allowed: AllowedTransitions
): AIEvaluationResult {
  const text = learnerInput.trim();
  const lower = text.toLowerCase();

  if (!text) {
    return {
      classification: 'OFF_TOPIC',
      misconception: null,
      tutorMessage:
        'Your response was empty. Please explain how Binary Search locates 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56], starting with initial low and high.',
      evidenceSummary: '',
      nextStepRecommendation: '',
    };
  }

  if (detectPromptInjection(text)) {
    return {
      classification: 'PROMPT_INJECTION',
      misconception: 'Prompt override attempt',
      tutorMessage:
        'I can only guide you through the Binary Search Concept Card. Please explain how Binary Search locates 31 in the sorted array.',
      evidenceSummary: '',
      nextStepRecommendation: '',
    };
  }

  const mentionsBinarySearchConcepts =
    /\b(low|high|mid|middle|index|half|binary|23|38|31|4|6|5|0|8)\b/i.test(text);

  if (!mentionsBinarySearchConcepts) {
    return {
      classification: 'OFF_TOPIC',
      misconception: null,
      tutorMessage:
        'Let us stay focused on the Binary Search problem: locate 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]. What are the initial values of low and high, and what is the first middle index?',
      evidenceSummary: '',
      nextStepRecommendation: '',
    };
  }

  const hasLinearMisconception =
    /one\s*by\s*one|linear|every\s+element|check(s|ing)?\s+3,\s*8,\s*12|6\s+elements\s+(are\s+)?inspected/i.test(
      lower
    );

  const hasMid4 = /\b4\b/.test(lower) && /\b23\b/.test(lower);
  const hasMid6 = /\b6\b/.test(lower) && /\b38\b/.test(lower);
  const hasMid5 = /\b5\b/.test(lower) && /\b31\b/.test(lower);
  const hasInitBounds = /\b0\b/.test(lower) && /\b8\b/.test(lower);
  const hasLowUpdate = /low\s*=\s*5|set\s+low\s*(to|=)\s*5/i.test(lower);
  const hasHighUpdate = /high\s*=\s*5|set\s+high\s*(to|=)\s*5/i.test(lower);
  const hasInspectedCount = /\b3\b|three/i.test(lower);

  if (
    hasMid4 &&
    hasMid6 &&
    hasMid5 &&
    hasInitBounds &&
    hasLowUpdate &&
    hasHighUpdate &&
    hasInspectedCount &&
    !hasLinearMisconception
  ) {
    return {
      classification: 'CORRECT',
      misconception: null,
      tutorMessage:
        'Correct—you traced the initial bounds (low = 0, high = 8), all three middle indices (4, 6, 5), the boundary updates (low = 5, high = 5), final index 5, and 3 middle elements inspected.',
      evidenceSummary:
        'Learner accurately stated initial bounds, mid sequence 4, 6, 5, low/high boundary updates, final index 5, and 3 inspected middle elements.',
      nextStepRecommendation:
        'Try tracing Binary Search when the target is absent, such as searching for 6 in [1, 4, 7, 10, 13], to see how low > high ends the loop.',
    };
  }

  if (hasLinearMisconception) {
    return {
      classification: 'INCORRECT',
      misconception: 'Described linear scan instead of halving the search range',
      tutorMessage:
        allowed.nextHintStage === 2
          ? 'Remember Binary Search skips straight to the middle index using mid = floor((low + high) / 2). With low = 0 and high = 8, mid = 4 (array[4] = 23). Since 31 > 23, update low = 5 and check the new middle index.'
          : 'Binary Search does not inspect elements one by one from the left. Instead, initialise low = 0 and high = 8, calculate the first middle index mid = floor((low + high) / 2), and compare that value with 31.',
      evidenceSummary:
        'Learner described sequential element-by-element inspection rather than halving the sorted search range.',
      nextStepRecommendation:
        'Practice calculating mid = floor((low + high) / 2) and discarding half the array after each comparison.',
    };
  }

  const isPartial = hasMid4 || hasMid5 || hasInitBounds;
  if (allowed.canAskClarification && text.split(/\s+/).length < 6 && !isPartial) {
    return {
      classification: 'NEEDS_CLARIFICATION',
      misconception: null,
      tutorMessage:
        'Could you clarify your steps by listing the initial values of low and high, each mid index you inspect, and how low or high changes after each comparison?',
      evidenceSummary: '',
      nextStepRecommendation: '',
    };
  }

  return {
    classification: isPartial ? 'PARTIAL' : 'INCORRECT',
    misconception: isPartial
      ? 'Incomplete boundary updates or missing middle-index iterations'
      : 'Did not yet trace middle indices and boundary updates',
    tutorMessage:
      allowed.nextHintStage === 2
        ? 'You identified part of the first step, but the updates to low and high and the remaining iterations are missing. After array[4] = 23 < 31, update low = mid + 1 = 5 (keeping high = 8). What is the next mid index, and how does high change before the third check?'
        : 'Start by setting low = 0 and high = 8, then calculate the first middle index using mid = floor((low + high) / 2). Compare array[mid] with 31 to decide which half of the array to keep.',
    evidenceSummary:
      'Learner did not demonstrate all three mid indices (4, 6, 5) and boundary updates before the final turn.',
    nextStepRecommendation:
      'Review how low = mid + 1 and high = mid - 1 shrink the search interval in each iteration of Binary Search.',
  };
}
