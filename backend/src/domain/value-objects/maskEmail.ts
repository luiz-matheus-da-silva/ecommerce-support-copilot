// "ana.souza@example.com" -> "an***@example.com": enough to recognise it, not
// enough to use it (the email is what unlocks an order, see Spec 06).
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@');
  if (at < 1) return '***';
  return `${email.slice(0, Math.min(2, at - 1))}***${email.slice(at)}`;
}

const EMAIL_IN_TEXT = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;

export function maskEmailsInText(text: string): string {
  return text.replace(EMAIL_IN_TEXT, maskEmail);
}
