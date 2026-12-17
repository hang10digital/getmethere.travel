// Small on purpose: the sign-up sheet and the Ask AI bubble (on every page) need these, not the rest of ai-ask.ts.

/** Longest question (api/ask.ts MAX_MESSAGE matches): a question, not a pasted essay. */
export const ASK_MESSAGE_MAX = 500;

/** /ask, asking `q` straight away when there is one. */
export const askHref = (q?: string) => {
  const m = q?.trim().slice(0, ASK_MESSAGE_MAX);
  return m ? `/ask?q=${encodeURIComponent(m)}` : '/ask';
};
