import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Plans aur Daam',
  description: 'Free pehla video, Creator 499 rupaye 30 din, auto-renew nahi, Studio 1,499. Credit ka matlab aur har video ka kharcha saaf.',
  alternates: { canonical: '/plans' },
  openGraph: { title: 'Plans aur Daam · Mugtee', description: 'Free pehla video, Creator 499 rupaye 30 din, auto-renew nahi, Studio 1,499. Credit ka matlab aur har video ka kharcha saaf.', url: '/plans' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
