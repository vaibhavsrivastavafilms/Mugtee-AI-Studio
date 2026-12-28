// Mugtee channel links — sirf woh channel jin par asal video hai.
// Jaanch: 28 Dec 2026, YouTube Data API se 100 channel live check.
// 27 channel par video mila, Senior Check band hai isliye 26 dikhaye gaye.
// Healing Aura is list mein nahi hai. Video na ho to channel yahan mat jodo.

export type MugteeChannel = {
  name: string
  handle: string
  country: 'India' | 'USA'
  videos: number
}

export const MUGTEE_CHANNELS: MugteeChannel[] = [
  { name: 'Mugtee', handle: '@MugteeAI', country: 'India', videos: 12 },
  { name: 'KhabarCanvas', handle: '@KhabarCanvas-i1y', country: 'India', videos: 5 },
  { name: 'DevpushP', handle: '@Devpushpum', country: 'India', videos: 101 },
  { name: 'Pui Pui Rhymes', handle: '@PuiPuiRhymes', country: 'India', videos: 13 },
  { name: 'Pui Pui Family India', handle: '@PuiPuiFamilyIndia', country: 'India', videos: 8 },
  { name: 'Sixty & Smart India', handle: '@SixtyAndSmartIndia', country: 'India', videos: 1 },
  { name: 'Money Traps India', handle: '@MoneyTrapsIndia', country: 'India', videos: 1 },
  { name: 'Mega Projects India', handle: '@MegaProjectsIndia15', country: 'India', videos: 1 },
  { name: 'Blueprint India', handle: '@BlueprintIndia15', country: 'India', videos: 3 },
  { name: 'Mugtee India', handle: '@MugteeIndia', country: 'India', videos: 11 },
  { name: 'Dog Adoption India', handle: '@DogAdoptionIndia', country: 'India', videos: 1 },
  { name: 'Cricket Canvas', handle: '@CricketCanvasIndia', country: 'India', videos: 1 },
  { name: 'Ghar System India', handle: '@GharSystemIndia', country: 'India', videos: 1 },
  { name: 'Tech Samjho Hindi', handle: '@TechSamjhoHindiIN', country: 'India', videos: 2 },
  { name: 'Agar Tum Hote', handle: '@AgarTumHoteIN', country: 'India', videos: 1 },
  { name: 'History India', handle: '@HistoryIndiaIN', country: 'India', videos: 1 },
  { name: 'Fannu Ki Duniya', handle: '@FannuKiDuniya', country: 'India', videos: 17 },
  { name: 'Money Traps America', handle: '@MoneyTrapsAmerica', country: 'USA', videos: 4 },
  { name: 'Mega Projects America', handle: '@MegaProjectsAmerica', country: 'USA', videos: 1 },
  { name: 'Blueprint Files', handle: '@BillionaireBlueprintFiles', country: 'USA', videos: 2 },
  { name: 'Cold Case Closed', handle: '@ColdCaseClosedTV', country: 'USA', videos: 1 },
  { name: 'Sixty & Smart USA', handle: '@SixtyAndSmartUSA', country: 'USA', videos: 4 },
  { name: 'Health System USA', handle: '@HealthSystemUSA', country: 'USA', videos: 1 },
  { name: 'Space Logic USA', handle: '@SpaceLogicUSA', country: 'USA', videos: 1 },
  { name: 'Scam Shield USA', handle: '@ScamShieldUSA-s5b', country: 'USA', videos: 4 },
  { name: 'Wild Logic USA', handle: '@WildLogicUSA', country: 'USA', videos: 1 },
]

export function channelUrl(channel: MugteeChannel): string {
  return `https://www.youtube.com/${channel.handle}`
}
