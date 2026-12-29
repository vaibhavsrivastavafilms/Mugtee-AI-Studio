// Mugtee Script Engine — director jaise soche, har baar alag script.
// Idea samjho -> topic pehchano -> angle chuno -> character topic ke hisaab se
// -> scene-wise asli voice line aur alag visual. Koi paid API nahi, free route.
// Same idea dobara chalao to naya hook, naya angle, nayi script milegi.
import type { CharacterLock, Mode, Plan, Scene } from './pipeline'
import { VIDEO_CREDIT_COST } from './render-plan'
import { qcImagePrompt } from './prompt-qc'
import { applyVideoTypeStyle, normalizeVideoType } from './video-types'
import { writeDocumentary } from './documentary'

// ---------- RNG: seed se chalta hai, har call par naya seed = nayi script ----------
function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
type Rand = () => number
const pick = <T,>(r: Rand, arr: readonly T[]): T => arr[Math.floor(r() * arr.length)]
function pickMany<T>(r: Rand, arr: readonly T[], n: number): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[copy[i], copy[j]] = [copy[j], copy[i]] }
  return copy.slice(0, Math.min(n, copy.length))
}

// ---------- Idea samjho: topic, samay, saaf shabd ----------
const STOP = new Set(('create make video videos second seconds sec minute minutes min reel reels short shorts documentary documenting long film ' +
  'banao banana banaye karo karna chahiye please ek ka ki ke ko mein me par se aur hai hain ho wala wali ' +
  'the a an of for on in to with and or my mera meri apna apni do de doon chahiye want need give').split(' '))
export function extractTopic(idea: string): string {
  const words = idea.toLowerCase().replace(/[^a-z0-9\u0900-\u097f\s-]/g, ' ').split(/\s+/)
    .filter(w => w && !STOP.has(w) && !/^\d+$/.test(w))
  return (words.join(' ') || idea.trim()).slice(0, 80)
}
export function parseDurationSec(idea: string, mode: Mode): number {
  const m = idea.toLowerCase().match(/(\d+)\s*(second|sec|minute|min)/)
  if (m) { const n = +m[1]; return Math.min(120, Math.max(5, m[2].startsWith('min') ? n * 60 : n)) }
  return mode === 'ad' ? 15 : 35
}

// ---------- Topic ki duniya: character, jagah, hook, beech, ant, visual ----------
interface World {
  id: string
  match: RegExp
  characters: CharacterLock[]
  settings: string[]
  hooks: string[]
  middles: string[]
  closings: string[]
  actions: string[]
  hashtags: string[]
  captions: string[]
  sceneEn: string
}
const WORLDS: World[] = [
  {
    id: 'geeta', sceneEn: 'Kurukshetra battlefield at dawn, wooden war chariot with horses and saffron flag behind them, distant armies and war flags in dust',
    match: /geeta|gita|krishna|arjun|shlok|mahabharat|kurukshetra/i,
    characters: [
      // Locked pehchan (Vaibhav QC 28 Dec raat): modern armor wale
      // do ajnabi ban gaye the. Krishna = neeli twacha, mor-mukut,
      // peela pitambar, bansuri; Arjun = vayask purush yoddha,
      // prachin kavach, Gandiva dhanush. Dono adult men, mahila nahi.
      { name: 'Shri Krishna aur Arjun', look: 'Krishna neeli twacha, mor-mukut, peela pitambar, bansuri kamar par, gyan dete hue; Arjun vayask purush yoddha, prachin kavach, Gandiva dhanush liye dhyaan se sunta hua — dono ka chehra har scene wahi', lookEn: 'two adult Indian men, left Lord Krishna blue skin, golden crown with peacock feather, yellow pitambar dhoti and angvastra, flute at waist, calm teaching hand gesture; right Arjuna adult male warrior, tied long black hair, ancient Indian kshatriya armour, holding tall Gandiva bow, listening', voice: 'Krishna ki gehri shaant awaaz, Arjun sunne wala' },
    ],
    settings: ['Kurukshetra ka maidan, subah ki sunehri dhoop, peeche rath aur jhande', 'rath ke paas khade Krishna-Arjun, hawa mein dhwaj lehrata hua', 'yuddh-bhoomi ke kinare, door shankh ki goonj, aasmaan kesariya'],
    hooks: [
      'Arjun ke haath kaanp rahe the, dhanush girne ko tha. Tab Krishna ne ek baat kahi jo aaj bhi kaam ki hai.',
      'Sochho, saamne apne hi khade hon aur ladna pade — Arjun wahi khada tha. Krishna ka jawab suno.',
      'Mann jab haar maan le, to Krishna ki ye seekh yaad karna.',
      'Ek sawal ne poora yuddh badal diya. Arjun ne poochha, Krishna ne samjhaya.',
      'Darr sabko lagta hai, Arjun ko bhi laga tha. Phir Krishna bole.',
    ],
    middles: [
      'Krishna bole — karm karo, phal ki chinta chhodo. Phal tumhare haath mein hai hi nahi.',
      'Jo ho gaya, uska shok mat karo. Jo hoga, uski chinta mat karo. Bas aaj ka karm karo.',
      'Mann hi dost hai, mann hi dushman. Jo mann ko jeet le, woh khud ko jeet leta hai.',
      'Aatma na marti hai, na maari jaati hai. Shareer badalta hai, sach nahi badalta.',
      'Sukh-dukh, jeet-haar — dono mein mann ek jaisa rakho, yahi asli taakat hai.',
      'Apna kaam chhota lage to bhi apna hai. Doosre ke raaste par chal kar sukh nahi milta.',
      'Jo mila hai, woh chhootega bhi. Isliye pakad kar mat baitho, aage badho.',
      'Gyaan se bada koi hathiyaar nahi, aur shanti se badi koi jeet nahi.',
    ],
    closings: [
      'Arjun ne dhanush uthaya. Tum bhi apna darr chhodo, aaj ka karm shuru karo.',
      'Kal agla shlok, agla arth. Series se jude raho.',
      'Ye baat ghar walon ko bhi sunao, kisi ka mann halka ho jayega.',
      'Mann shaant, raasta saaf. Jai Shri Krishna.',
    ],
    actions: ['Krishna rath ke paas khade Arjun ko gyan dete hue, Arjun dhanush thaame sunta hua', 'Arjun sawal bhari nazar se Krishna ko dekhta hua, Krishna shaant muskurahat se samjhate hue', 'Krishna aasmaan ki taraf ishara karte hue, peeche rath aur dhwaj', 'rath ke ghode bechain, hawa mein dhwaj lehrata hua, Krishna-Arjun saath khade', 'Arjun dhanush thaame khada, mann shaant hota hua, Krishna ka haath aashirwad mein'],
    hashtags: ['#BhagavadGita', '#ShriKrishna', '#DevpushP'],
    captions: ['{topic} — Krishna ki seekh, Arjun ke sawal ke saath.', 'Mann ka darr aur Krishna ka jawab. {topic}'],
  },
  {
    id: 'kids', sceneEn: 'colorful Indian courtyard, marigold flowers, butterflies, sunny day',
    match: /pui pui|bachch|bacch|kids|rhyme|nursery|khilona|cartoon kahani/i,
    characters: [
      { name: 'Pui Pui', look: 'side ponytail, ek laal bow, peeli phoolon wali dress, chhoti bindi — chehra har scene wahi', lookEn: 'cute 3D animated baby girl toddler with one huge bright red bow on her side ponytail, the bow is bright red, wearing a yellow floral dress, small bindi, big happy eyes', voice: 'meethi bacchon wali gaati awaaz' },
    ],
    settings: ['rang-biranga aangan, genda phool aur titliyan', 'ped ke neeche chaarpai, dhoop chhaon khelti hui', 'gaon ki gali, mitti ke ghar, aasmaan mein patang'],
    hooks: [
      'Pui Pui aayi, taali bajao! Aaj {topic} ki masti hogi.',
      'Ghoom ghoom Pui Pui naache, dekho kya hota hai!',
      'Chhoti si Pui Pui, badi si masti — shuru karein?',
      'Mummy Papa dekho, Pui Pui kya kar rahi hai!',
    ],
    middles: [
      'Ek do teen, Pui Pui hanse. Chaar paanch chhe, sab saath naache.',
      'Titli udi, Pui Pui bhaagi. Hansi goonji, gali jaagi.',
      'Dadi ne bulaya, Dada ne hasaya. Pui Pui ne sabko nachaya.',
      'Chhota kadam, badi khushi. Pui Pui ki yahi duniya.',
      'Mor naacha, hiran kooda. Pui Pui ka dil khila.',
      'Nani ki godi, Bua ki hansi. Pui Pui sabki pyaari.',
    ],
    closings: [
      'Pui Pui ko pyaar do, kal phir khelenge!',
      'Taali bajao, gaana khatm. Pui Pui phir aayegi!',
      'Sabki pyaari Pui Pui, bye bye!',
    ],
    actions: ['Pui Pui gol ghoom kar naachti hui', 'taali bajati, hansti hui', 'titli ke peeche bhaagti hui', 'parivaar ke beech mein koodti hui', 'haath hila kar bye karti hui'],
    hashtags: ['#PuiPuiRhymes', '#KidsSong', '#NurseryRhyme'],
    captions: ['{topic} — Pui Pui ke saath masti bhara gaana!', 'Bacchon ke liye {topic}, Pui Pui style mein.'],
  },
  {
    id: 'money', sceneEn: 'cozy Indian home, table with diary and calculator, warm window light',
    match: /paisa|paise|money|bachat|invest|share|stock|loan|emi|bank|salary|kamai|budget/i,
    characters: [
      { name: 'Ramesh Uncle', look: '60 saal ke uncle, safed kurta, chashma, haath mein hisaab wali diary — chehra har scene wahi', lookEn: 'kind 60 year old Indian uncle, white kurta, glasses, holding a diary', voice: 'samjhane wali buzurg awaaz' },
      { name: 'Priya', look: '30 saal ki mahila, neeli saree, haath mein phone aur calculator — chehra har scene wahi', lookEn: '30 year old Indian woman, blue saree, holding phone and calculator', voice: 'saaf, bharose wali mahila awaaz' },
    ],
    settings: ['ghar ki mez par hisaab ki diary, chai ka cup paas mein', 'bank ke bahar ki bench, subah ki bheed', 'dukaan ke counter par galla aur register'],
    hooks: [
      '{topic} mein sabse badi galti yahi hoti hai, aur pata bhi nahi chalta.',
      'Mahine ke ant mein paisa kahan gaya? Jawab {topic} mein chhupa hai.',
      'Ek chhoti aadat badlo, {topic} ka hisaab badal jayega.',
      'Log mehnat karte hain, phir bhi bachat nahi hoti. Wajah suno.',
    ],
    middles: [
      'Pehle kharcha likho, phir kaato. Bina likhe bachat hoti hi nahi.',
      'Chhoti rakam roz bachaoge to saal mein badi rakam banegi, hisaab karke dekho.',
      'Udhar ka paisa meetha lagta hai, byaaj kadwa hota hai.',
      'Jo cheez zaroorat nahi, woh sasti mile to bhi mehngi hai.',
      'Pehle apne liye bachao, bache hue se kharcha karo. Ulta karoge to bachega hi nahi.',
      'Ek galti dohraoge to nuksaan bhi dohra hoga.',
    ],
    closings: [
      'Aaj se hisaab likhna shuru karo, kal se bachat dikhegi.',
      'Ye baat ghar mein sabko batao, paisa sabka bachega.',
      'Agli baar {topic} ka doosra pehlu, jude raho.',
    ],
    actions: ['diary mein hisaab likhta hua', 'calculator par rakam jodta hua', 'chai peete hue sochta hua', 'galle mein sikke daalta hua', 'phone par bank balance dekhta hua'],
    hashtags: ['#Paisa', '#Bachat', '#HindiCreator'],
    captions: ['{topic} — seedhi baat, kaam ki baat.', '{topic} mein ye galti mat karna.'],
  },
  {
    id: 'tech', sceneEn: 'modern editing desk with glowing screens, cozy studio, neon gold light',
    match: /phone|mobile|\bapp\b|\bai\b|computer|laptop|internet|whatsapp|youtube|instagram|tech|software|robot|editing/i,
    characters: [
      { name: 'Mugtee', look: 'black-gold hooded robot, gold cat ears, funny, kabhi gussa nahi — chehra har scene wahi', lookEn: 'small robot mascot with shiny black metal body and gold trim, round metal robot head under black hood, two gold metal cat ears, glowing gold round robot eyes, metal arms, a robot not a human, no human skin, no hair', voice: 'Agastya, mazedaar dost wali awaaz' },
    ],
    settings: ['asal editing setup, monitor par timeline, kamre ki garam roshni', 'mez par phone aur laptop, peeche shelf par camera', 'neon halki roshni wala studio kone'],
    hooks: [
      '{topic} ka ye jugaad tumne pehle kyun nahi dekha?',
      'Ruko, {topic} mein time barbaad karna band karo. Ye tareeka dekho.',
      'Main Mugtee, aur aaj {topic} ka asaan raasta dikhata hoon.',
      'Ye setting badli aur {topic} ka kaam aadha ho gaya.',
    ],
    middles: [
      'Pehle ye kholo, phir ye dabao. Bas, kaam shuru.',
      'Zyada tar log yahi galti karte hain, isliye atakte hain.',
      'Chhota sa badlaav, bada farak. Khud karke dekho.',
      'Ye wala option chhupa hota hai, isliye kisi ko milta nahi.',
      'Ek baar set kar do, roz ka jhanjhat khatm.',
    ],
    closings: [
      'Try karke batao kaisa laga, Mugtee kal phir aayega.',
      'Dost ko bhejo jiska {topic} mein time jaata hai.',
      'Aise jugaad roz chahiye to jude raho.',
    ],
    actions: ['monitor ki taraf ishara karta hua', 'phone utha kar dikhata hua', 'keyboard par tez type karta hua', 'camera ki taraf dekh kar hansta hua', 'screen par bada button dabata hua'],
    hashtags: ['#MugteeAI', '#TechJugaad', '#HindiCreator'],
    captions: ['{topic} ka asaan jugaad, Mugtee ke saath.', '{topic} — ye tareeka try karo.'],
  },
  {
    id: 'food', sceneEn: 'warm Indian kitchen, steam rising from a pan, spices in bowls',
    match: /khana|recipe|chai|nashta|roti|sabzi|mithaas|kheer|bhojan|swad/i,
    characters: [
      { name: 'Kamla Aunty', look: '55 saal ki aunty, hari saree, baal jude mein, haath mein belan — chehra har scene wahi', lookEn: 'elderly 55 year old Indian grandmother aunty with grey hair in a bun and gentle wrinkles, wearing a green saree, holding a rolling pin, not a young girl', voice: 'ghar jaisi garam awaaz' },
    ],
    settings: ['ghar ki rasoi, khidki se dhoop, masalon ke dabbe', 'aangan mein chulha aur mitti ki handi', 'mez par thaali sajti hui, bhaap uthti hui'],
    hooks: [
      '{topic} aisa banao ki khushboo se padosi aa jaye.',
      'Meri maa {topic} mein ek cheez daalti thi, wahi swad ka raaz hai.',
      'Hotel wala swad ghar par, {topic} ki asaan vidhi suno.',
    ],
    middles: [
      'Pehle aanch dheemi rakho, jaldi karoge to swad bigdega.',
      'Namak ant mein, masala beech mein — yahi kram hai.',
      'Thoda sa ghee, thoda sa sabr. Bas yahi chahiye.',
      'Bhaap uthe to samjho khana bol raha hai, main taiyaar hoon.',
      'Chakh kar dekho, phir apne hisaab se badlo.',
    ],
    closings: [
      'Bana kar batao kaisa bana, Kamla Aunty khush hogi.',
      'Recipe save kar lo, tyohar par kaam aayegi.',
    ],
    actions: ['handi mein chamcha ghumati hui', 'thaali sajati hui', 'masala soongh kar muskurati hui', 'roti belti hui', 'bhaap wali thaali camera ko dikhati hui'],
    hashtags: ['#GharKaKhana', '#Recipe', '#HindiCreator'],
    captions: ['{topic} — ghar wala swad, asaan vidhi.', '{topic} aise banao, sab khush.'],
  },
  {
    id: 'business', sceneEn: 'small Indian shop counter with shelves full of goods, morning light',
    match: /dukaan|business|customer|grahak|bechna|marketing|brand|shop|startup/i,
    characters: [
      { name: 'Suresh Bhaiya', look: '40 saal ke dukaan-daar, check shirt, gale mein gamchha — chehra har scene wahi', lookEn: '40 year old Indian shopkeeper, check shirt, towel on shoulder, standing in his shop', voice: 'bazaar wali seedhi awaaz' },
    ],
    settings: ['chhoti dukaan ka counter, peeche samaan ki shelf', 'bazaar ki gali, subah dukaan khulti hui', 'dukaan ke bahar board lagta hua'],
    hooks: [
      '{topic} mein grahak nahi aata? Galti samaan mein nahi, tareeke mein hai.',
      'Meri dukaan khaali rehti thi, phir {topic} mein ek badlaav kiya.',
      'Badi dukaan jeet-ti hai aisa nahi hai. {topic} ka khel samjho.',
    ],
    middles: [
      'Grahak pehle bharosa khareedta hai, samaan baad mein.',
      'Daam kam karne se pehle wajah batao, grahak rukega.',
      'Jo grahak ek baar khush gaya, woh das ko laata hai.',
      'Dukaan saaf, board saaf, baat saaf — aadha kaam ho gaya.',
      'Roz ek grahak ka naam yaad karo, rishta banta hai.',
    ],
    closings: [
      'Kal se ek badlaav karo, hafte mein farak dikhega.',
      'Dukaan wale dost ko ye video bhejo.',
    ],
    actions: ['counter par grahak se baat karta hua', 'shelf par samaan sajata hua', 'board par daam likhta hua', 'grahak ko chai pilata hua', 'shutter kholta hua subah'],
    hashtags: ['#Business', '#Dukaan', '#HindiCreator'],
    captions: ['{topic} — dukaan ki seedhi seekh.', '{topic} mein ye badlaav karo.'],
  },
  {
    id: 'health', sceneEn: 'bright clean clinic room, green plant, soft daylight',
    match: /sehat|health|bimaari|dawai|exercise|yoga|neend|thakaan|dard/i,
    characters: [
      { name: 'Dr. Meena', look: '45 saal ki doctor, safed coat, gale mein stethoscope, shaant muskurahat — chehra har scene wahi', lookEn: '45 year old Indian woman doctor, white coat, stethoscope, calm smile', voice: 'shaant, samjhane wali awaaz' },
    ],
    settings: ['saaf clinic ka kamra, khidki se hariyali', 'subah ka park, log tahalte hue', 'ghar ki balcony, paudhe aur chai'],
    hooks: [
      '{topic} ko halke mein lena sabse badi bhool hai.',
      'Shareer pehle ishara deta hai, {topic} mein wahi ishara samjho.',
      'Dawai se pehle aadat dekho, {topic} ki jad wahi hai.',
    ],
    middles: [
      'Neend poori nahi to din bhar shareer ladta rehta hai.',
      'Roz thoda chalo, shareer khud shukriya bolega.',
      'Paani kam peene se aadhi thakaan wahi se aati hai.',
      'Dard badhe ya lambe samay rahe to doctor ko dikhao, andaza mat lagao.',
      'Khana samay par, aaram samay par — yahi asal dawai hai.',
    ],
    closings: [
      'Aaj ek aadat badlo, shareer saath dega.',
      'Ghar ke badon ko ye baat zaroor batao.',
    ],
    actions: ['report dekh kar samjhati hui', 'park mein tahalti hui', 'paani ka glass peeti hui', 'mareez ki nabz dekhti hui', 'khidki ke paas gehri saans leti hui'],
    hashtags: ['#Sehat', '#HealthTips', '#HindiCreator'],
    captions: ['{topic} — doctor ki seedhi salah.', '{topic} mein ye dhyaan rakho.'],
  },
  {
    id: 'fannu', sceneEn: 'lush green Indian jungle, big banyan tree, river and sunlight rays',
    match: /fannu|saanp|naag|cobra|jungle/i,
    characters: [
      { name: 'Fannu', look: 'teal-hara cobra saanp, safed kurta, laal gamchha, maathe par tilak, haath-pair nahi — har scene wahi saanp', lookEn: 'front view of a friendly teal-green cobra snake facing camera, big cute snake head with large friendly eyes and forked tongue out, wide cobra hood spread behind the head, tilak on forehead, red gamcha scarf around neck, white kurta on upper body, coiled snake tail below, no arms, no legs, a snake not a human, not a hooded person', voice: 'mazedaar Bihari andaaz wali awaaz' },
    ],
    settings: ['hara-bhara jungle, bada bargad ka ped', 'nadi kinare pathar par baitha Fannu', 'pedon ke beech dhoop ki kirnein'],
    hooks: [
      'Fannu aaya, jungle mein hungama! {topic} suno.',
      'Saanp se sab darte hain, par Fannu dost hai. {topic} ki baat suno.',
      'Fannu ne phan phailaya aur ek kamaal ki baat boli.',
    ],
    middles: [
      'Jungle ka niyam seedha hai, jo samjhe woh bache.',
      'Darr se bhaago mat, dimaag se kaam lo.',
      'Chhota ho ya bada, har jaan ki keemat hai.',
      'Fannu bola, hasi ke saath seekh bhi milegi.',
    ],
    closings: [
      'Fannu kal phir aayega, jungle ki nayi baat lekar!',
      'Taali bajao, Fannu khush ho gaya!',
    ],
    actions: ['phan phaila kar naachta hua saanp', 'ped par lipta hua, camera ko dekhta hua', 'nadi kinare sar hilata hua', 'gamchha hawa mein lehrata hua'],
    hashtags: ['#FannuKiDuniya', '#Jungle', '#HindiCreator'],
    captions: ['{topic} — Fannu ke saath jungle ki masti.', 'Fannu aaya! {topic}'],
  },
  {
    id: 'hanuman', sceneEn: 'ancient temple with orange flags, bright morning daylight, clear blue sky',
    match: /hanuman|bajrang|pawanputra/i,
    characters: [
      { name: 'Shri Hanuman', look: 'kesariya shareer, sunehra mukut, haath mein gada, lambi poonchh, vinamr muskurahat — har scene wahi', lookEn: 'front view of Lord Hanuman the monkey god facing camera in bright daylight, clearly visible kind monkey face, orange body, golden crown, holding a big golden gada mace, long tail curled up, living animated character, not a statue, not a silhouette', voice: 'bhakti bhari gambhir awaaz' },
    ],
    settings: ['mandir ke saamne kesariya jhande lehrate hue', 'pahaad par suraj ugta hua, Hanuman khade', 'aasmaan mein udte Hanuman, baadal neeche'],
    hooks: [
      'Jai Bajrang Bali! {topic} se mann ko taakat milegi.',
      'Sankat aaye to Hanuman ka naam lo, {topic} suno.',
      'Pawanputra ki bhakti aur shakti, {topic} mein suno.',
    ],
    middles: [
      'Hanuman ji ne Ram ka naam liya aur samundar paar kar gaye. Naam mein hi taakat hai.',
      'Seva sabse badi bhakti hai, Hanuman ji ne yahi sikhaya.',
      'Darr wahan nahi rukta jahan Hanuman ka naam goonjta hai.',
      'Vinamrata aur shakti saath chalein, yahi Bajrang Bali ki pehchan hai.',
    ],
    closings: [
      'Jai Shri Ram, Jai Hanuman!',
      'Roz subah naam lo, din nirbhay guzrega.',
    ],
    actions: ['haath jode khade Hanuman, gada paas rakhi', 'aasmaan mein udte hue', 'mandir ke saamne aashirwad dete hue', 'poonchh ghumate hue muskurate'],
    hashtags: ['#Hanuman', '#JaiShriRam', '#DevpushP'],
    captions: ['{topic} — Jai Bajrang Bali.', '{topic} suno, mann nirbhay hoga.'],
  },
  {
    id: 'devotional', sceneEn: 'home temple corner with diya lamps, flowers and incense smoke, golden glow',
    match: /bhajan|mantra|pooja|puja|mandir|aarti|devi|ganesh|shiv|\bram\b/i,
    characters: [
      { name: 'Bhakt parivaar', look: 'parivaar paramparik kapdon mein, haath jode, chehre par shanti — har scene wahi parivaar', lookEn: 'Indian family in traditional clothes large in center foreground, hands folded in prayer, peaceful faces, diya lamp glow', voice: 'bhajan wali meethi awaaz, gaaya hua' },
    ],
    settings: ['mandir mein diye ki roshni, phool aur ghanti', 'ghar ke pooja sthan par aarti hoti hui', 'subah nadi kinare suraj ugta hua'],
    hooks: [
      'Mann ashant hai to {topic} suno, shanti khud aayegi.',
      'Subah ki pehli ghanti aur {topic} ka swar.',
      'Diya jalao, aankhein band karo, {topic} shuru karo.',
    ],
    middles: [
      'Naam lete lete mann thaharta hai, saans dheemi hoti hai.',
      'Bhakti mein dikhawa nahi, sirf sachcha mann chahiye.',
      'Har shabd ke saath bojh halka hota jaata hai.',
      'Ghar mein goonjti awaaz, dil mein utarti shanti.',
    ],
    closings: [
      'Roz subah suno, din shaant guzrega.',
      'Parivaar ke saath baith kar suno, yahi asli sukh hai.',
    ],
    actions: ['aarti ki thaali ghumata parivaar', 'diya jalati hui', 'haath jod kar aankhein band kiye', 'ghanti bajti hui close-up mein', 'phool chadhata hua'],
    hashtags: ['#Bhajan', '#Shanti', '#DevpushP'],
    captions: ['{topic} — mann ki shanti ke liye.', '{topic} suno, din ban jayega.'],
  },
]
const GENERIC: World = {
  id: 'generic', sceneEn: 'Indian home balcony at evening, warm golden light',
  match: /$^/,
  characters: [
    { name: 'Aman', look: '28 saal ka naujawan, neeli shirt, dost jaisi muskurahat — chehra har scene wahi', lookEn: '28 year old Indian young man, blue shirt, friendly smile', voice: 'dost jaisi Hindi awaaz' },
    { name: 'Sunita Didi', look: '35 saal ki mahila, peeli kurti, baal khule — chehra har scene wahi', lookEn: '35 year old Indian woman, yellow kurti, open hair, warm smile', voice: 'saaf mahila awaaz' },
    { name: 'Mugtee', look: 'black-gold hooded robot, gold cat ears, funny — chehra har scene wahi', lookEn: 'small robot mascot with shiny black metal body and gold trim, round metal robot head under black hood, two gold metal cat ears, glowing gold round robot eyes, metal arms, a robot not a human, no human skin, no hair', voice: 'Agastya, mazedaar awaaz' },
  ],
  settings: ['ghar ki balcony, shaam ki roshni', 'gali ke nukkad par chai ki dukaan', 'kamre ki mez, khidki se dhoop', 'park ki bench, ped ki chhaon'],
  hooks: [
    '{topic} — ye baat sun kar tum ruk jaoge.',
    'Sochha tha {topic} asaan hai, phir asal baat samajh aayi.',
    '{topic} par sab bolte hain, sach koi nahi batata. Main batata hoon.',
    'Ek din {topic} ne mujhe bada sabak sikhaya.',
    '{topic} shuru karne se pehle ye jaan lo.',
  ],
  middles: [
    'Pehla kadam chhota rakho, rukna mat.',
    'Galti yahi hoti hai ki log beech mein chhod dete hain.',
    'Roz thoda karoge to mahine mein bada farak dikhega.',
    'Doosron se tulna band karo, apni raftaar pakdo.',
    'Jo seekha hai woh kisi ko sikhao, tab pakka hota hai.',
    'Mushkil aaye to raasta badlo, manzil nahi.',
  ],
  closings: [
    'Aaj se shuru karo, kal khud ko shukriya bologe.',
    'Ye baat us dost ko bhejo jise iski zaroorat hai.',
    'Kal iska agla hissa, jude raho.',
  ],
  actions: ['camera ki taraf dekh kar baat karta hua', 'chai ka cup utha kar sochta hua', 'notebook mein likhta hua', 'khidki se bahar dekhta hua', 'dost ke kandhe par haath rakhta hua', 'seedhiyan chadhta hua'],
  hashtags: ['#Mugtee', '#HindiCreator', '#Shorts'],
  captions: ['{topic} — seedhi baat, kaam ki baat.', '{topic} par ye suno.'],
}
const ANGLES = ['sawal se shuruaat', 'kahani wala andaaz', 'galti pakdo', 'sachchai kholo', 'challenge do', 'pehle-baad dikhao', 'dost ko samjhao']
// QC 27 Dec raat: har scene alag shot (close-up/side profile) se chehra
// badal raha tha aur doosra character frame se gayab ho raha tha.
// Character Lock sabse upar hai — isliye har scene wahi framing:
// medium shot, kamar se upar, camera ki taraf, saare character frame mein.
const SHOT_EN = 'medium two-shot waist up facing camera'
// Background har scene thoda alag — warna wahi seed+prompt se har scene
// ek hi tasveer repeat hoti thi (27 Dec live test). Chehra/framing wahi.
const BG_VARIATIONS = ['golden light', 'flags waving in wind', 'soft clouds', 'sun rays behind', 'birds in sky', 'warm evening glow', 'morning mist']
const SHOTS = ['close-up chehra', 'wide shot poora mahaul', 'over-the-shoulder shot', 'side profile shot', 'neeche se upar wala shot', 'dheere zoom-in hota shot']
const BEAT_TITLES = ['Shuruaat', 'Baat aage', 'Asal pal', 'Seekh', 'Badlaav', 'Gehrai', 'Aakhri baat']

const fill = (line: string, topic: string, idea: string) =>
  line.replaceAll('{topic}', topic).replaceAll('{idea}', idea)

export interface ScriptOptions {
  seed?: number
  character?: CharacterLock | null
  aspect?: '9:16' | '16:9'
  /** User ka chuna samay (8/16/24/32) — idea ke samay se upar. */
  durationSec?: number
  /** User ka chuna video type (2D/3D Pixar/realistic…). */
  videoType?: string
}

/** Director brain: idea -> har baar alag, topic ke hisaab ki script. */
export function writeScript(ideaRaw: string, mode: Mode, opts: ScriptOptions = {}): Plan {
  const idea = (ideaRaw || 'Meri kahani').trim().slice(0, 140)
  const seed = (opts.seed ?? (Date.now() ^ Math.floor(Math.random() * 1e9))) >>> 0
  const r = rng(hash(idea.toLowerCase()) ^ seed)
  const topic = extractTopic(idea)
  const world = WORLDS.find(w => w.match.test(idea)) ?? GENERIC
  const angle = pick(r, ANGLES)

  // Character: user ne khud chuna ho to wahi, warna topic ke hisaab se.
  const userChar = opts.character && opts.character.name && opts.character.name !== 'Mugtee' ? opts.character : null
  const character = userChar ?? (world.id === 'generic' || world.characters.length > 1 ? pick(r, world.characters) : world.characters[0])

  // Documentary: lamba video, chapter-wise, hamesha Landscape 16:9.
  // Host wahi locked character, B-roll map/timeline/chart/archival.
  if (mode === 'documentary') {
    return writeDocumentary(idea, { seed, character, topic, durationSec: opts.durationSec })
  }

  const totalSec = opts.durationSec && [8, 16, 24, 32].includes(opts.durationSec) ? opts.durationSec : parseDurationSec(idea, mode)
  const sceneCount = Math.max(2, Math.min(12, Math.round(totalSec / (opts.durationSec ? 4 : 5))))
  const perScene = Math.round((totalSec / sceneCount) * 10) / 10

  const hook = fill(pick(r, world.hooks), topic, idea)
  const middles = pickMany(r, world.middles, Math.max(0, sceneCount - 2))
  const closing = fill(pick(r, world.closings), topic, idea)
  const lines = [hook, ...middles.map(m => fill(m, topic, idea)), closing].slice(0, sceneCount)
  const actions = pickMany(r, world.actions, sceneCount)
  const settings = pickMany(r, world.settings, sceneCount)
  const shots = pickMany(r, SHOTS, sceneCount)
  const aspect = opts.aspect ?? '9:16'

  const scenes: Scene[] = lines.map((voiceLine, i) => {
    const action = actions[i % actions.length]
    const setting = settings[i % settings.length]
    const shot = shots[i % shots.length]
    const visual = `${character.name} (${character.look}) — ${action}, ${setting}, ${shot}, full body motion, real environment`
    return {
      id: i + 1,
      title: i === 0 ? 'Hook' : i === lines.length - 1 ? 'Ant' : BEAT_TITLES[i % BEAT_TITLES.length],
      voiceLine, visual, durationSec: perScene, status: 'ready' as const,
      // Image prompt English mein, character pehle, chhota — Hinglish lamba
      // prompt free image model ko bhatka deta tha, character galat banta tha.
      // Prompt QC script bante hi: ginti pakki, ek sar ek chehra,
      // framing lock — generation waste na ho (Vaibhav, 28 Dec).
      imagePrompt: qcImagePrompt(
        `${applyVideoTypeStyle('', opts.videoType)}: ${character.lookEn || character.name}, looking at camera, ${world.sceneEn}, ${SHOT_EN}, ${BG_VARIATIONS[i % BG_VARIATIONS.length]}, ${aspect === '9:16' ? 'vertical' : 'landscape'}, identical face and outfit every scene, no text, no watermark`,
        character, aspect).prompt,
    }
  })

  // Credit hisaab ek hi jagah (render-plan): storyboard-motion 35/video,
  // animation 270/video — scene ginti se nahi badhta.
  const credits = VIDEO_CREDIT_COST.storyboardMotion
  const seriesDays = mode === 'series'
    ? pickMany(r, world.middles, 7).map((m, d) => `Din ${d + 1}: ${fill(m, topic, idea)}`)
    : undefined
  return {
    mode, title: idea, hook, scenes, totalSec: Math.round(perScene * scenes.length),
    credits, animationCredits: VIDEO_CREDIT_COST.animation, character, seriesDays,
    caption: fill(pick(r, world.captions), topic, idea),
    hashtags: world.hashtags,
    angle, topic, seed, videoType: normalizeVideoType(opts.videoType),
  }
}
