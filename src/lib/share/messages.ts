/** WhatsApp "click to chat" link with a prefilled message. Opens WhatsApp; the player still presses send. */
export function whatsappUrl(text: string): string {
  return 'https://wa.me/?text=' + encodeURIComponent(text);
}

/** Room invite (master spec §13A). */
export function inviteMessage({ code, url }: { code: string; url: string }): string {
  return `Your December reputation is on the line. I've created a DARE ME! room. Join my crew and let's see who chickens out first. ${url} Room code: ${code}`;
}

/** Challenge text that goes with a shared card or challenge link. */
export function challengeMessage({ personaTitle, completed, total, url }: { personaTitle: string; completed: number; total: number; url: string }): string {
  const who = /^still\b/i.test(personaTitle)
    ? "Apparently, I'm still warming up."
    : `Apparently, I'm a Certified ${personaTitle.replace(/^The\s+/i, '')}.`;
  return `${who} I completed ${completed} out of ${total} dares. Think you can beat me? Discover your own December personality: ${url}`;
}
