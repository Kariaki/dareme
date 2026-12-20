import 'server-only';
import { createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export interface Caller { ownerId: string }

type Verifier = ReturnType<typeof createAdminClient>;
let verifier: Verifier | null = null;
// One long-lived client so the signing keys (JWKS) stay cached between requests.
const tokenVerifier = () => (verifier ??= createAdminClient());

const subject = (r: { data: { claims?: { sub?: unknown } } | null; error: unknown }) => {
  const sub = !r.error ? r.data?.claims?.sub : undefined;
  return typeof sub === 'string' && sub ? { ownerId: sub } : null;
};

/**
 * Who is calling: the device's anonymous Supabase user id.
 * Browsers send the session in cookies; scripts (load test) may send `Authorization: Bearer <jwt>`.
 * Tokens are verified locally (JWKS) where the project uses asymmetric JWT signing keys.
 * Returns null when there is no valid session, and the route answers 401.
 */
export async function getCaller(req: Request): Promise<Caller | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  try {
    const auth = req.headers.get('authorization');
    if (auth?.toLowerCase().startsWith('bearer ')) {
      // Asymmetric (ES256/RS256) tokens are verified locally against the cached JWKS;
      // only legacy HS256 projects fall back to asking the auth server.
      return subject(await tokenVerifier().auth.getClaims(auth.slice(7).trim()));
    }
    const supabase = await createServerClient();
    return subject(await supabase.auth.getClaims());
  } catch {
    return null;
  }
}
