import type { User } from '@supabase/supabase-js'

/**
 * No-login mode (19 Dec 2026, Vaibhav ka faisla):
 * Supabase paused hai, isliye sign-in kaam nahi karta.
 * Login gate hata kar site guest/demo mode mein khulti hai.
 * Login wapas laana ho to sirf ye flag false kar do.
 */
// Phase 0 (27 Dec 2026): naya Supabase ready hai. Env set hote hi login chalu,
// env na ho to guest mode taaki site toote nahi. Force band: NEXT_PUBLIC_NO_LOGIN=1
export const NO_LOGIN_MODE =
  process.env.NEXT_PUBLIC_NO_LOGIN === '1' ||
  !process.env.NEXT_PUBLIC_SUPABASE_URL ||
  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/** Guest user jo layouts ko diya jata hai jab koi session na ho. */
export const GUEST_USER = {
  id: 'guest',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'guest@mugtee.in',
  email_confirmed_at: new Date(0).toISOString(),
  phone: '',
  confirmed_at: new Date(0).toISOString(),
  last_sign_in_at: new Date(0).toISOString(),
  app_metadata: { provider: 'guest', providers: ['guest'] },
  user_metadata: { full_name: 'Guest Creator', name: 'Guest Creator' },
  identities: [],
  created_at: new Date(0).toISOString(),
  updated_at: new Date(0).toISOString(),
  is_anonymous: true,
} as unknown as User
