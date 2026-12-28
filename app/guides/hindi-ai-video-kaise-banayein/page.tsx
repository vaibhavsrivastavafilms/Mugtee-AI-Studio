import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Hindi AI video kaise banayein — storyboard pehle, credit baad mein | Mugtee Guide',
  description: 'Ek line ke idea se Hindi AI video banane ka poora raasta: storyboard, character lock, awaaz, credit hisaab, quality aur download. Asal galtiyon ke saath.',
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-9">
      <h2 className="font-display text-2xl sm:text-3xl leading-tight mb-3">{title}</h2>
      <div className="space-y-3 text-[15px] text-luxe/80 leading-relaxed">{children}</div>
    </section>
  )
}

export default function HindiAiVideoGuide() {
  return (
    <main className="min-h-screen bg-background text-luxe">
      <article className="container max-w-3xl mx-auto px-5 sm:px-6 py-12">
        <Link href="/guides" className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.25em] uppercase text-luxe/70 hover:text-gold-300 mb-8">
          <ArrowLeft className="w-3.5 h-3.5" /> Saare guide
        </Link>
        <div className="text-[10px] tracking-[0.3em] uppercase text-gold-300 mb-3">Mugtee Guide · 8 minute · 28 December 2026</div>
        <h1 className="font-display text-4xl sm:text-5xl leading-[1.12] mb-5">
          Hindi AI video kaise banayein — storyboard pehle, credit baad mein
        </h1>
        <p className="text-luxe/70 text-base leading-relaxed mb-10">
          Mugtee par pehle paid user ke saath ek asal galti hui: 270 credit ka 14 second
          animation bana, lekin character aur awaaz sahi nahi aayi. Paisa waste ho gaya.
          Isi galti se ye guide bana hai. Sahi kram ye hai — pehle storyboard dekho,
          galti wahi theek karo, phir credit kharch karo.
        </p>

        <Section title="1. Ek line mein idea likho">
          <p>
            Lambi kahani se shuru mat karo. Ek line kaafi hai: kiske baare mein, kya hoga,
            aur aakhir mein kya seekh ya maza milega. Jaise — &quot;Dadi Pui Pui ko pehla
            kadam chalana sikhati hai, Maa peeche khadi hai.&quot; Is ek line mein character,
            jagah aur bhavna teeno saaf hain.
          </p>
          <p>
            Kamzor idea hai &quot;ek achhi si kahani banao&quot;. Usmein na character hai,
            na ghatna. Video bhi waisa hi dhundhla banega, aur credit waste hoga.
          </p>
        </Section>

        <Section title="2. Video type, format aur samay chuno">
          <p>
            Baccho ki kahani ke liye 3D Pixar, seedhi seekh ke liye 2D ya Stickman, asal
            jagah dikhani ho to Realistic, aur lambi jaankari ke liye Documentary sahi rehta
            hai. Shorts aur Reel ke liye Vertical 9:16, lambi video ke liye Landscape 16:9.
          </p>
          <p>
            Samay chhota rakho pehli baar. 8 ya 16 second mein baat kehna seekh jaoge to
            32 second apne aap asaan lagega, aur credit bhi kam lagega. Mugtee par samay,
            format, model aur quality chunte hi kul credit pehle dikh jata hai — wahi
            dekh kar faisla karo.
          </p>
        </Section>

        <Section title="3. Storyboard dekho — yahi sabse zaruri step hai">
          <p>
            Video banne se pehle har scene ki alag tasveer dekho. Teen cheezein jaancho:
            character wahi hai ya badal gaya, ek hi sar aur chehra hai ya do ban gaye,
            aur tasveer mein wohi dikh raha hai jo awaaz mein bola jayega.
          </p>
          <p>
            Galti dikhe to wahi scene badlo ya usi ek scene ki tasveer dobara banao.
            Storyboard muft hai, video mehnga hai. Hamari sabse badi seekh yahi hai:
            storyboard par pakdi galti muft padti hai, video par pakdi galti credit khaati hai.
          </p>
        </Section>

        <Section title="4. Character lock pakka karo">
          <p>
            Har scene mein wahi chehra, wahi kapde, wahi pehchan — ye character lock hai.
            Apne character ki photo hai to use upload karo, phir wahi character har scene
            mein chalega. Bina photo ke AI har scene mein naya chehra bana sakta hai.
          </p>
          <p>
            Video banne se pehle confirm karo ki chuna hua character hi har scene mein
            rahega. Character badla dikhe to video reject karo, post mat karo — darshak
            pehchan se judta hai, badla chehra bharosa todta hai.
          </p>
        </Section>

        <Section title="5. Awaaz chuno, chup-chaap badli awaaz kabhi nahi">
          <p>
            Hindi awaaz mein shabd saaf hona sabse zaruri hai. Awaaz chunne ke baad suno:
            naam sahi bola gaya, rukna sahi jagah hai, aur awaaz tasveer se milti hai ya nahi.
          </p>
          <p>
            Ek asal shikayat ye aayi thi ki chuni hui awaaz lagi hi nahi aur doosri awaaz
            chup-chaap lag gayi. Sahi vyavhaar ye hai: chuni awaaz na mile to video ruke,
            wajah saaf dikhe, aur credit na kate. Awaaz badalna ho to faisla aapka hona chahiye.
          </p>
        </Section>

        <Section title="6. Credit hisaab pehle, button baad mein">
          <p>
            Video dabane se pehle teen ank dekho: balance kitna hai, is video mein kitna
            lagega, aur baad mein kitna bachega. Animation mehnga hota hai kyunki character
            asal mein chalta-bolta hai. Storyboard-motion sasta hai lekin tasveer sirf
            zoom-pan hoti hai, character hilta nahi — dono ka farak pehle samjho.
          </p>
          <p>
            Quality bhi credit badalti hai. 360 par aadha, 720 par poora aur 1080 par
            dugna credit lag sakta hai. Pehli baar 720 sahi rehta hai. Credit kam hon to
            samay chhota karo, quality ghatao — bada pack lene ka dabav sahi raasta nahi hai.
          </p>
        </Section>

        <Section title="7. Video bane to aankh se jaancho">
          <p>
            File ban jaana kaafi nahi hai. Poora video dekho: asal motion hai ya tasveer
            hil rahi hai, kahin video rukta to nahi jabki awaaz chal rahi ho, samay utna
            hi hai jitna chuna tha, aur aakhir mein download saaf hota hai ya nahi.
          </p>
          <p>
            Kharab bane to credit wapas maango. Mugtee par awaaz proper na aaye to poora
            credit wapas, aadha animation bane to baaki credit wapas, aur video pasand na
            aaye to neeche credit wapas wala button hai. Paisa dekar kharab video rakhna
            aapki majboori nahi honi chahiye.
          </p>
        </Section>

        <Section title="8. Post karte samay do baatein">
          <p>
            Pehli, AI se bana video hai to platform par AI disclosure do. Doosri, jis
            jaankari par video bana hai uska asal source link description mein do. Ye do
            baatein channel ko policy ke andar rakhti hain aur darshak ka bharosa badhati hain.
          </p>
          <p>
            Short ya Reel hai to YouTube aur Instagram dono par ek saath post karo, file
            apne paas saved rakho. Ek jagah post karke doosri bhool jaana aam galti hai.
          </p>
        </Section>

        <section className="rounded-2xl glass border border-gold-soft p-6 mb-10">
          <h2 className="font-display text-2xl mb-3">Credit waste rokne ki checklist</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-luxe/80 leading-relaxed">
            <li>Idea ek line mein saaf hai</li>
            <li>Storyboard har scene ka dekha, galti theek ki</li>
            <li>Character har scene mein wahi hai</li>
            <li>Awaaz chuni hui hi lagegi, badli to rukega</li>
            <li>Kul credit aur bacha balance pehle dikha</li>
            <li>Samay aur quality jaan-bujh kar chune</li>
            <li>Video aankh se dekha, freeze nahi hai</li>
          </ul>
        </section>

        <div className="rounded-3xl p-8 glass-strong border border-gold-500/40 text-center">
          <h2 className="font-display text-2xl mb-2">Pehla video storyboard se shuru karo</h2>
          <p className="text-luxe/65 text-sm mb-5 max-w-md mx-auto">
            Ek line likho, storyboard muft dekho, OK ho tabhi video banao.
          </p>
          <Link href="/director" className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-gold-gradient text-black text-sm font-medium shadow-gold-glow hover:opacity-90 transition">
            Video banao <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <footer className="mt-14 pt-6 border-t border-white/[0.06] flex flex-wrap gap-5 text-[11px] tracking-wider uppercase text-muted-foreground">
          <Link href="/guides" className="hover:text-gold-300">Guide</Link>
          <Link href="/" className="hover:text-gold-300">Home</Link>
          <Link href="/plans" className="hover:text-gold-300">Plans</Link>
          <Link href="/about" className="hover:text-gold-300">About</Link>
          <Link href="/contact" className="hover:text-gold-300">Contact</Link>
          <Link href="/privacy" className="hover:text-gold-300">Privacy</Link>
          <Link href="/terms" className="hover:text-gold-300">Terms</Link>
        </footer>
      </article>
    </main>
  )
}
