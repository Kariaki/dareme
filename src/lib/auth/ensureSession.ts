'use client';
import { createBrowserClient } from '@/lib/supabase/browser';

let pending: Promise<string> | null = null;

/**
 * The device's stable anonymous user id. Signs in anonymously once if there is no session;
 * the session lives in cookies, so it survives refreshes and the server can read it.
 */
export function ensureSession(): Promise<string> {
  pending ??= (async () => {
    const supabase = createBrowserClient();
    const { data } = await supabase.auth.getSession();
    if (data.session?.user) return data.session.user.id;
    const { data: signedIn, error } = await supabase.auth.signInAnonymously();
    if (error || !signedIn.user) throw error ?? new Error('anonymous sign-in failed');
    return signedIn.user.id;
  })().catch((e) => {
    pending = null; // allow a retry after a network failure
    throw e;
  });
  return pending;
}
