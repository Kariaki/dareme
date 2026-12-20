// LOCAL STUB of track 3's share helpers (src/lib/share). Swap to the real module at integration;
// signatures and strings match plan 03 Task 3.
export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function inviteMessage(input: { code: string; url: string }): string {
  return `Your December reputation is on the line. I've created a DARE ME! room. Join my crew and let's see who chickens out first. ${input.url} Room code: ${input.code}`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
