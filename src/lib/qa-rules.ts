/**
 * Traveller Q&A rules shared by the app and api/qa.ts. Pure: no React Native, no Supabase (API functions
 * import it, see npm run check:api). Lengths must match traveller-qa.sql.
 */
export const QA_LIMITS = { question: 300, answer: 800, min: 10 } as const;

const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|co|info|biz|me|ly|app|link|shop|xyz|site|online|ru|cn)\b)/i;
const EMAIL = /[a-z0-9._%+-]+\s*(@|\(at\)|\[at\])\s*[a-z0-9.-]+\s*(\.|\(dot\)|\[dot\])\s*[a-z]{2,}/i;
// Nine or more digits in a row, allowing spaces, dots, dashes and brackets between them: a phone number.
const PHONE = /(\+?\d[\s().-]*){9,}/;
const HANDLE = /(^|\s)@[a-z0-9_.]{3,}/i;
const SHOUTING = /^[^a-z]*[A-Z]{12,}[^a-z]*$/;

/** What's wrong with a post before it goes anywhere, or null. */
export function qaProblem(kind: 'ask' | 'answer', text: string): string | null {
  const t = text.trim();
  const max = kind === 'ask' ? QA_LIMITS.question : QA_LIMITS.answer;
  if (t.length < QA_LIMITS.min) return kind === 'ask' ? 'Write a bit more so people know what you’re asking.' : 'Write a bit more so it helps the next person.';
  if (t.length > max) return `Keep it under ${max} characters.`;
  if (LINK.test(t)) return 'Please leave out links. Name the place instead.';
  if (EMAIL.test(t)) return 'Please leave out email addresses.';
  if (PHONE.test(t)) return 'Please leave out phone numbers.';
  if (HANDLE.test(t)) return 'Please leave out social media handles.';
  if (SHOUTING.test(t)) return 'Please don’t write it all in capitals.';
  if (/(.)\1{7,}/.test(t)) return 'That looks like a typo. Please tidy it up.';
  return null;
}

/** A friendly line for each reason the database or the screen gives. */
export function qaReasonText(reason: string, cityName?: string): string {
  const city = cityName || 'there';
  switch (reason) {
    case 'signin':
      return 'Sign in to ask or answer.';
    case 'confirm':
      return 'Confirm your email first: open the link we sent when you signed up.';
    case 'suspended':
      return 'Posting isn’t available on this account. Contact support if you think that’s a mistake.';
    case 'paused':
      return 'Your posting is paused for now because some of your posts were hidden or turned down. It comes back on its own.';
    case 'paid':
      return 'Asking is for verified members (Traveller plan and up). It keeps Q&A free of bots.';
    case 'paid_or_been':
      return `Answering is for verified members, people who live in ${city}, or anyone who’s been there on a trip in their account.`;
    case 'gone':
      return 'That question isn’t there any more.';
    case 'blocked':
      return 'You can’t answer this person’s questions.';
    case 'answered':
      return 'You’ve already answered this one. Take your answer down to write a new one.';
    case 'daily':
      return 'That’s the most you can post today. Try again tomorrow.';
    case 'monthly':
      return 'That’s the most you can post this month (30 questions, 100 answers). It frees up as older posts pass 30 days.';
    case 'duplicate':
      return 'You’ve already asked that.';
    case 'screen_spam':
      return 'That reads like an ad or promotion, so it can’t go up.';
    case 'screen_abuse':
      return 'Please keep it kind. Posts can’t be rude or offensive.';
    case 'screen_personal':
      return 'Please leave out contact details and anyone’s personal information.';
    case 'screen_unsafe':
      return 'That can’t go up here.';
    case 'screen_off_topic':
      return `Keep it to travelling in ${city}.`;
    default:
      return 'That couldn’t go up. Please try again.';
  }
}
