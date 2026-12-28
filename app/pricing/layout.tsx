import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Mugtee ke plans: Free, Creator 499 rupaye, Studio 1,499 rupaye 30 din, auto-renew nahi.',
  alternates: { canonical: '/pricing' },
  openGraph: { title: 'Pricing · Mugtee', description: 'Mugtee ke plans: Free, Creator 499 rupaye, Studio 1,499 rupaye 30 din, auto-renew nahi.', url: '/pricing' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
