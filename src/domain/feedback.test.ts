import { describe, expect, test } from 'vitest';

import { FEEDBACK_KINDS, MAX_FEEDBACK_LENGTH, feedbackProblem, readyFeedback } from './feedback';

describe('feedbackProblem', () => {
  test('accepts a plain message', () => {
    expect(feedbackProblem('الزر مش بيشتغل')).toBeNull();
  });

  test('asks for more when the message is empty or too short', () => {
    expect(feedbackProblem('')).not.toBeNull();
    expect(feedbackProblem('  ؟ ')).not.toBeNull();
  });

  test('refuses a message longer than the limit', () => {
    expect(feedbackProblem('ا'.repeat(MAX_FEEDBACK_LENGTH + 1))).not.toBeNull();
    expect(feedbackProblem('ا'.repeat(MAX_FEEDBACK_LENGTH))).toBeNull();
  });
});

describe('readyFeedback', () => {
  test('trims the message and keeps the kind', () => {
    expect(readyFeedback('idea', '  نضيف شارة جديدة \n')).toEqual({ kind: 'idea', message: 'نضيف شارة جديدة' });
  });

  test('has three kinds, each with a label', () => {
    expect(FEEDBACK_KINDS.map((entry) => entry.kind)).toEqual(['bug', 'idea', 'question']);
    expect(FEEDBACK_KINDS.every((entry) => entry.label !== '')).toBe(true);
  });
});
