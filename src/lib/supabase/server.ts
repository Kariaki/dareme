import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient as createSsrClient } from '@supabase/ssr';

/** Request-scoped client (anon key + the caller's cookies). Use it to read auth.uid(). */
export async function createServerClient() {
  const store = await cookies();
  return createSsrClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component: cookies are read-only there; middleware refreshes them.
        }
      },
    },
  });
}
