import type { Metadata } from 'next'
import VideoToolWizard from '@/components/video-tool/video-tool-wizard'

export const metadata: Metadata = {
  title: 'Mugtee Video Tool · Script Likho, Video Banao',
  description:
    'Sasta video tool free raaste par: script, locked character, storyboard pass, voice, animation queue aur download. Har step par cost pehle, free raasta ₹0.',
  alternates: { canonical: '/video-tool' },
}

/**
 * Sasta Video Tool MVP (19 Dec 2026, Vaibhav 1A free raasta).
 * Guest mode mein khulta hai (no-login mode), koi login gate nahi.
 * Asli generation backend abhi joda nahi gaya hai.
 */
export default function VideoToolPage() {
  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-[#050505] text-white">
      <VideoToolWizard />
    </div>
  )
}
