import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { tryCreateSupabaseServerClient } from '@/lib/supabase/server'
import {
  APP_ROUTE_LOGIN_FALLBACK,
  loginRedirectUrl,
} from '@/lib/auth/public-routes'
import DashboardShell from '@/components/shell/dashboard-shell'
import { GUEST_USER, NO_LOGIN_MODE } from '@/lib/auth/no-login'
import { MugteeAssistant } from '@/components/mugtee/mugtee-assistant'

export const dynamic = 'force-dynamic'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Auth-gated app shell — middleware + layout redirect unauthenticated users.
  const supabase = NO_LOGIN_MODE ? null : await tryCreateSupabaseServerClient()
  let user = supabase
    ? (await supabase.auth.getUser()).data.user
    : null

  if (!user) {
    if (NO_LOGIN_MODE) {
      user = GUEST_USER
    } else {
      const pathname = (await headers()).get('x-pathname') ?? APP_ROUTE_LOGIN_FALLBACK
      redirect(loginRedirectUrl(pathname))
    }
  }

  return (
    <DashboardShell user={user}>
      {children}
      <Suspense fallback={null}>
        <MugteeAssistant />
      </Suspense>
    </DashboardShell>
  )
}
