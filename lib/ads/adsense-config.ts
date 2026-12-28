/**
 * Google AdSense publisher ID.
 *
 * Taiyaari note (28 Dec 2026): mugtee.in ka AdSense mugtee AI Studio
 * wale Gmail account par banega. Purana hardcoded publisher code hata
 * diya gaya hai taki galat account ka code site ya ads.txt mein na rahe.
 * Sahi account pakka hone par Vercel mein NEXT_PUBLIC_ADSENSE_CLIENT
 * (ca-pub-...) set karo; tabhi script aur ads.txt seller line chalu hogi.
 */
const rawClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim() || ''

export const ADSENSE_CLIENT_ID = /^ca-pub-\d+$/.test(rawClient) ? rawClient : ''

export const ADSENSE_PUBLISHER_ID = ADSENSE_CLIENT_ID.replace(/^ca-/, '')

export const ADSENSE_SCRIPT_SRC = ADSENSE_CLIENT_ID
  ? `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`
  : ''

/** Ad unit slot IDs — create in AdSense console, set in Vercel env. */
export const ADSENSE_SLOTS = {
  dashboard: process.env.NEXT_PUBLIC_ADSENSE_SLOT_DASHBOARD?.trim() || '',
  generation: process.env.NEXT_PUBLIC_ADSENSE_SLOT_GENERATION?.trim() || '',
} as const
