// Mugtee Customer Service Agent (28 Dec 2026, Vaibhav ka nirdesh)
// Niyam pakke hain:
// - User ke sawal ka jawab Hindi/Hinglish mein, saaf aur sach.
// - Complaint le, ticket bane, haal dashboard mein dikhe.
// - Credit refund ke niyam jaane aur wahi bataye jo site par asal hai.
// - Paisa (money) refund agent kabhi khud nahi karega, na vaada karega.
//   Paisa wapas ki maang hamesha Vaibhav (founder) ke paas jayegi.

export type SupportCategory =
  | 'credit-refund'
  | 'money-refund'
  | 'payment'
  | 'video-quality'
  | 'voice'
  | 'character'
  | 'credit-cost'
  | 'plan'
  | 'how-to'
  | 'complaint'
  | 'general'

export interface SupportAnswer {
  reply: string
  category: SupportCategory
  /** true = insaan (Vaibhav) ko dekhna hoga, ticket escalated rahega */
  needsHuman: boolean
  /** true = ye complaint hai, ticket open rahega */
  isComplaint: boolean
}

const has = (s: string, words: string[]) => words.some((w) => s.includes(w))

export type SupportLang = 'hi' | 'en'

const EN_REPLIES: Record<SupportCategory, string> = {
  'money-refund': 'I understand you are asking for a money refund. To be clear, I cannot process a money refund myself; that decision is taken only by our founder, Vaibhav. I have created a ticket and sent your request to him. Meanwhile, if your video did not come out well, you can get its credits back and remake it free of charge using the "Video achha nahi laga — credit wapas karo" button below the video. Please share your login email here so the ticket can be linked to your account.',
  'credit-refund': 'Here are the credit refund rules: 1) If the voice is not proper, the full credit is returned automatically. 2) If an animation is only partly made, only the completed part is charged and the rest is returned. 3) If you do not like a video, press the credit-return button below it and remake it free of charge. 4) The storyboard is shown free first; credit is charged only after you approve it, so credit is not wasted on a wrong video. If none of this happened in your case, tell me what happened and I will create a ticket for the team.',
  payment: 'After payment, the pack is activated on the same account you were logged in with, so please check that account first. Creator is Rs 499 for 400 credits and Studio is Rs 1,499 for 1,200 credits, each for 30 days with no auto-renewal. If payment succeeded but credits did not arrive, share your login email and the payment time here; a ticket will go to the founder and the credits will be added after checking. Please do not pay again.',
  voice: 'Sorry about the voice. The default voice is ElevenLabs; if it is unavailable, Gemini is used, and the robotic voice is only the last resort. If you selected ElevenLabs and it is unavailable, generation stops with a clear message — the voice never changes silently, and no credit is charged. If the voice was not proper, the full credit should have been returned automatically. If it was not, tell me here and I will create a ticket.',
  character: 'Character lock means the same character in every scene. Confirm the character on the Director page before making the video; the character you choose never changes because of the plan. If you have an image of your character, upload it under "Apne character ki image hai?" and every scene will be animated from that image. The image is used only for that video; it is not saved or shared.',
  'video-quality': 'Sorry about the video. First, the difference: in Animation the character actually moves and speaks; in Storyboard-motion the image zooms and pans and the character does not move. The credit for both is shown before the video is made. The storyboard is shown free first; change it and approve it, and only then is the video made. The video is made for exactly the duration you selected. If you did not like the video, use the credit-return button below it and remake it free of charge. If the problem remains, tell me what went wrong and I will create a ticket.',
  'credit-cost': 'Credit is shown clearly before the video is made — duration, Vertical or Landscape, model and quality, along with the total credit and your remaining balance. As a guide: animation is 62 credits for 8 seconds, 124 for 16 seconds, 247 for 32 seconds and 270 for 35 seconds at 720p. At 360p it is half, and at 1080p it is double. Storyboard-motion is 35 credits for 35 seconds (32 credits for 32 seconds). Choose a shorter duration or 360p to save credit.',
  plan: 'The Free plan gives 35 credits for 1 storyboard-motion video with a watermark. Creator is Rs 499 for 30 days and 400 credits — 4 videos in total (1 animation + 3 storyboard-motion). Studio is Rs 1,499 for 30 days and 1,200 credits — 14 videos in total. There is no auto-renewal, and you can pay by UPI or card. You also get a weekly quota of 35 credits, and referring a friend gives extra credit to both of you. Everything is stated clearly on the Plans page.',
  'how-to': 'There are just 5 steps: 1) Write your idea in one line. 2) Choose the video type — 2D, 3D Pixar, Realistic, Documentary and more; the credit is shown right there. 3) See the storyboard free of charge, make changes and approve it. 4) Confirm the voice and credit. 5) Your video is ready — download it. Login is one click with Google, and after login your credits and videos stay safe.',
  complaint: 'Sorry about this. I have created a ticket and sent your complaint to the team. Please tell me a little more — what you were trying to make, what happened, and your login email — so we can check quickly. If the video did not come out well, the credit-return button is below the video and you can remake it free of charge.',
  general: 'Hello, I am the Mugtee customer service agent. Making a video, credit, plans, voice or any complaint — write it here. If it is a complaint, I will create a ticket and pass it to the team. A money refund is decided only by the founder, and I will pass that request to him as well.',
}

export function supportAgentReply(raw: string, lang: SupportLang = 'hi'): SupportAnswer {
  const answer = supportAgentReplyHi(raw)
  if (lang === 'en') return { ...answer, reply: EN_REPLIES[answer.category] }
  return answer
}

function supportAgentReplyHi(raw: string): SupportAnswer {
  const s = ` ${raw.toLowerCase()} `

  // Paisa refund — sabse pehle, agent kabhi khud nahi karega
  if (
    has(s, ['paisa wapas', 'paise wapas', 'money refund', 'cash refund', 'refund chahiye', 'refund karo', 'refund do']) &&
    !has(s, ['credit'])
  ) {
    return {
      category: 'money-refund',
      needsHuman: true,
      isComplaint: true,
      reply:
        'Samajh gaya, aapko paisa wapas chahiye. Saaf baat ye hai ki paisa refund main khud nahi kar sakta, ye faisla sirf founder Vaibhav lete hain. Aapki baat ticket bana kar unke paas bhej di hai. Tab tak, agar video kharab bana tha to uske credit wapas mil sakte hain taki aap dobara muft bana saken — video ke neeche "Video achha nahi laga — credit wapas karo" wala button hai. Apna login wala email yahi likh dijiye taki ticket aapke account se jud jaye.',
    }
  }

  // Credit refund ke niyam
  if (has(s, ['credit wapas', 'credit refund', 'credit kat', 'credit gaya', 'credit waste', '270'])) {
    return {
      category: 'credit-refund',
      needsHuman: false,
      isComplaint: true,
      reply:
        'Credit wapas ke niyam ye hain: 1) Awaaz proper na aaye to poora credit apne aap wapas mil jata hai. 2) Animation aadha bane to sirf bane hisse ka credit katega, baaki wapas. 3) Video achha na lage to video ke neeche "Video achha nahi laga — credit wapas karo" button dabao, credit wapas mil jayega aur dobara muft bana sakte ho. 4) Storyboard pehle muft dikhta hai, OK ke baad hi video ka credit katega, taki galat video par credit waste na ho. Agar inme se kuch aapke saath nahi hua, to yahi likho kya hua tha, ticket bana kar team ko bhej dunga.',
    }
  }

  // Payment / pack activate nahi hua
  if (has(s, ['payment', 'pay kiya', 'paisa diya', 'pack nahi', 'activate', '499', '1499', 'upi', 'razorpay'])) {
    return {
      category: 'payment',
      needsHuman: true,
      isComplaint: true,
      reply:
        'Payment ke baad pack usi account mein activate hota hai jisse login karke pay kiya tha — pehle wahi account check karo. Creator ₹499 mein 400 credit, Studio ₹1,499 mein 1,200 credit milte hain, 30 din ke liye, auto-renew nahi hota. Agar payment safal dikha par credit nahi aaye, to login wala email aur payment ka samay yahi likh do, ticket founder ke paas jayega aur jaanch karke credit jod diya jayega. Dobara payment mat karo.',
    }
  }

  // Awaaz ki shikayat
  if (has(s, ['awaaz', 'voice', 'elevenlabs', 'kokoro', 'robotic', 'bol nahi'])) {
    return {
      category: 'voice',
      needsHuman: false,
      isComplaint: true,
      reply:
        'Awaaz ke liye maafi. Niyam ye hai: default awaaz ElevenLabs hai, woh na mile to Gemini, robotic sabse aakhri. ElevenLabs chuna ho aur woh uplabdh na ho to generation rukegi aur saaf message aayega — awaaz chup-chaap kabhi nahi badlegi, aur credit bhi nahi katega. Agar awaaz proper nahi aayi thi to poora credit apne aap wapas milna chahiye. Nahi mila to yahi likho, ticket bana dunga.',
    }
  }

  // Character lock / upload
  if (has(s, ['character', 'chehra', 'face', 'lock', 'photo upload', 'image upload'])) {
    return {
      category: 'character',
      needsHuman: false,
      isComplaint: false,
      reply:
        'Character lock matlab har scene mein wahi character. Director page par character pakka karo, video banne se pehle confirm tick karna hoga ki yahi character har scene mein rahega — chuna character plan se kabhi nahi badlega. Apne character ki image hai to "Apne character ki image hai?" mein upload karo, usi image se har scene mein animation hoga. Image sirf usi video ke liye use hoti hai, save ya share nahi hoti.',
    }
  }

  // Video kharab / duration / storyboard farak
  if (has(s, ['video kharab', 'video achha nahi', 'video bura', 'duration', 'second ka', 'storyboard', 'animation nahi', 'freeze', 'ruk gaya'])) {
    return {
      category: 'video-quality',
      needsHuman: false,
      isComplaint: true,
      reply:
        'Video ke liye maafi. Pehle farak saaf kar dun: Animation mein character asal mein chalta-bolta hai, Storyboard-motion mein tasveer zoom/pan hoti hai, character hilta nahi — dono ka credit video banne se pehle dikhta hai. Storyboard pehle muft dikhta hai, badlaav karke OK karo, tabhi video banta hai. Samay jitna chuna, video utna hi banta hai. Video achha na laga ho to neeche credit wapas wala button hai, dobara muft banao. Phir bhi dikkat rahe to kya galat hua yahi likho, ticket bana dunga.',
    }
  }

  // Credit kharcha / quality
  if (has(s, ['kitna credit', 'credit lagega', '360', '720', '1080', 'quality'])) {
    return {
      category: 'credit-cost',
      needsHuman: false,
      isComplaint: false,
      reply:
        'Credit video banne se pehle saaf dikhta hai — samay, Vertical ya Landscape, model aur quality chunne par kul credit aur bacha balance dono. Andaaz ye hai: animation 8 second 62, 16 second 124, 32 second 247, 35 second 270 credit (720p par). 360p par aadha credit, 1080p par dugna. Storyboard-motion 35 second 35 credit, 32 second 32 credit. Chhota samay ya 360p chun kar credit bacha sakte ho.',
    }
  }

  // Plan / daam / free
  if (has(s, ['plan', 'daam', 'price', 'free', 'muft', 'coupon', 'referral', 'bonus', 'quota'])) {
    return {
      category: 'plan',
      needsHuman: false,
      isComplaint: false,
      reply:
        'Free mein 35 credit milte hain, kul 1 storyboard-motion video, watermark ke saath. Creator ₹499, 30 din, 400 credit — kul 4 video (1 animation + 3 storyboard-motion). Studio ₹1,499, 30 din, 1,200 credit — kul 14 video. Auto-renew nahi hota, UPI ya card se le sakte ho. Har hafte 35 credit ka quota bhi milta hai, aur dost ko reference karne par dono ko extra credit milta hai. Sab Plans page par saaf likha hai.',
    }
  }

  // Kaise banayein
  if (has(s, ['kaise', 'banana hai', 'banao', 'shuru', 'download', 'login'])) {
    return {
      category: 'how-to',
      needsHuman: false,
      isComplaint: false,
      reply:
        'Bas 5 step hain: 1) Ek line mein idea likho. 2) Video type chuno — 2D, 3D Pixar, Realistic, Documentary jaise option hain, credit wahi dikhega. 3) Storyboard muft dekho, badlaav karke OK karo. 4) Awaaz aur credit pakka karo. 5) Video haath mein — download karo. Login Google se ek click mein hota hai, login ke baad credit aur video surakshit rehte hain.',
    }
  }

  // Aam complaint
  if (has(s, ['complaint', 'shikayat', 'problem', 'dikkat', 'galat', 'kharab', 'nahi chala', 'fail'])) {
    return {
      category: 'complaint',
      needsHuman: true,
      isComplaint: true,
      reply:
        'Shikayat ke liye maafi, aapki baat ticket bana kar team ko bhej di hai. Thoda aur bata dijiye — kya banane ki koshish ki thi, kya hua, aur login wala email kya hai — taki jaanch jaldi ho. Agar video kharab bana tha to credit wapas wala button video ke neeche hai, dobara muft bana sakte ho.',
    }
  }

  return {
    category: 'general',
    needsHuman: false,
    isComplaint: false,
    reply:
      'Namaste, main Mugtee ka customer service agent hoon. Video banana, credit, plan, awaaz ya koi shikayat — jo bhi ho, yahi likh dijiye. Shikayat hogi to ticket bana kar team tak pahuncha dunga. Paisa refund ka faisla sirf founder lete hain, woh baat bhi main un tak pahuncha dunga.',
  }
}
