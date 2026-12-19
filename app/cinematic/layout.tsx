// Mugtee cinematic workflow — auth-gated immersive creator routes.
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { tryCreateSupabaseServerClient } from '@/lib/supabase/server'
import { APP_ROUTE_LOGIN_FALLBACK, loginRedirectUrl } from '@/lib/auth/public-routes'
import { NO_LOGIN_MODE } from '@/lib/auth/no-login'

export const dynamic = 'force-dynamic'

export default async function CinematicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = (await headers()).get('x-pathname') ?? ''
  const isPublicExample = pathname.startsWith('/cinematic/examples')

  if (isPublicExample) {
    return (
      <div className="min-h-[100dvh] bg-background text-foreground">{children}</div>
    )
  }

  const supabase = NO_LOGIN_MODE ? null : await tryCreateSupabaseServerClient()
  const user = supabase ? (await supabase.auth.getUser()).data.user : null

  if (!user && !NO_LOGIN_MODE) {
    redirect(loginRedirectUrl(pathname || APP_ROUTE_LOGIN_FALLBACK))
  }

  return <div className="min-h-[100dvh] bg-background text-foreground">{children}</div>
}
