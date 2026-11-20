/** A note from the family to whoever looks after the app: a problem, an idea or a question. */

export type FeedbackKind = 'bug' | 'idea' | 'question';

export const FEEDBACK_KINDS: readonly { readonly kind: FeedbackKind; readonly label: string }[] = [
  { kind: 'bug', label: 'مشكلة' },
  { kind: 'idea', label: 'اقتراح' },
  { kind: 'question', label: 'سؤال' },
];

export const MIN_FEEDBACK_LENGTH = 3;
/** The database enforces the same limit, so a long paste cannot fill it. */
export const MAX_FEEDBACK_LENGTH = 1000;

export interface ReadyFeedback {
  readonly kind: FeedbackKind;
  readonly message: string;
}

/** What is wrong with the message, in words for the family, or null when it can be sent. */
export function feedbackProblem(message: string): string | null {
  const length = message.trim().length;
  if (length < MIN_FEEDBACK_LENGTH) return 'اكتب رسالتك الأول.';
  if (length > MAX_FEEDBACK_LENGTH) return `الرسالة أطول من ${MAX_FEEDBACK_LENGTH} حرف. اختصرها شوية.`;
  return null;
}

export function readyFeedback(kind: FeedbackKind, message: string): ReadyFeedback {
  return { kind, message: message.trim() };
}
