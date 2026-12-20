import 'server-only';
import { createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export interface Caller { ownerId: string }

/**
 * Who is calling: the device's anonymous Supabase user id.
 * Browsers send the session in cookies; scripts (load test) may send `Authorization: Bearer <jwt>`.
 * Returns null when there is no valid session, and the route answers 401.
 */
export async function getCaller(req: Request): Promise<Caller | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  try {
    const auth = req.headers.get('authorization');
    if (auth?.toLowerCase().startsWith('bearer ')) {
      const { data, error } = await createAdminClient().auth.getUser(auth.slice(7).trim());
      return !error && data.user ? { ownerId: data.user.id } : null;
    }
    const supabase = await createServerClient();
    const { data, error } = await supabase.auth.getClaims();
    const sub = !error ? data?.claims?.sub : undefined;
    return typeof sub === 'string' && sub ? { ownerId: sub } : null;
  } catch {
    return null;
  }
}
