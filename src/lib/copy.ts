/** Every line the site shows. English for the screen, Hindi for the voice and the Hindi screen. */
import { L, type Lang, type Line } from './lang'
import { rupees, type FieldKey, type Fields } from './types'

export const BRAND = 'Vaani'

export const LABEL: Record<FieldKey, Line> = {
  product_type: L('Product', 'क्या है'),
  fabric: L('Fabric', 'कपड़ा'),
  technique: L('Technique', 'कैसे बना'),
  colour: L('Colour', 'रंग'),
  price: L('Price', 'दाम'),
  motif: L('Design', 'डिज़ाइन'),
  days: L('Time taken', 'बनाने में'),
  origin: L('Origin', 'जगह'),
  extras: L('Special', 'खास बात'),
}

/** One short question for each field. The app asks one thing at a time. */
export const QUESTION: Record<FieldKey, Line> = {
  product_type: L('What is it? A sari, a suit, or something else?', 'यह क्या है? साड़ी, सूट या कुछ और?'),
  fabric: L('Which fabric is it?', 'कपड़ा कौन सा है?'),
  technique: L('How was it made?', 'यह कैसे बनाया है?'),
  colour: L('What colour is it?', 'रंग कौन सा है?'),
  price: L('What is the price?', 'इसका दाम कितना है?'),
  motif: L('Which design is on it?', 'इस पर कौन सी डिज़ाइन है?'),
  days: L('How many days did it take?', 'बनाने में कितने दिन लगे?'),
  origin: L('Where was it made?', 'यह कहाँ बना है?'),
  extras: L('Anything else special?', 'कोई और खास बात?'),
}

/** Lines the app says aloud (always in Hindi) and shows in the voice bubble. */
export const SAY = {
  describe: L(
    'Tell us about it: what it is, the fabric, the colour, how it was made, how long it took, and the price.',
    'अपने सामान के बारे में बताइए। क्या है, कपड़ा, रंग, कैसे बना, कितने दिन लगे और दाम।',
  ),
  describeOffline: L(
    'No network. Speak now, and we will save your voice on this device.',
    'नेटवर्क नहीं है। आप बोलिए, हम आवाज़ फोन में सेव कर लेंगे।',
  ),
  stillThere: L('We are listening. Go on.', 'हम सुन रहे हैं, बोलिए।'),
  speakAgain: L('That was not clear. Come a little closer and speak again.', 'आवाज़ साफ़ नहीं आई। थोड़ा पास आकर दोबारा बोलिए।'),
  guided: L('No problem. We will ask one thing at a time.', 'कोई बात नहीं। हम एक-एक करके पूछते हैं।'),
  micDenied: L('The microphone is blocked. Allow it in the browser settings.', 'माइक बंद है। सेटिंग में माइक चालू कीजिए।'),
  noSpeechSupport: L('This browser cannot listen. Open the site in Chrome.', 'इस ब्राउज़र में आवाज़ नहीं चलती। क्रोम में खोलिए।'),
  thinking: L('Understanding…', 'समझ रहे हैं…'),
  gotIt: L('Got it.', 'समझ गए।'),
  notClear: L('We did not catch that.', 'समझ नहीं आया।'),
  priceCheck: (heard: number, other: number) =>
    L(
      `You said ${rupees(heard)}. Which price is right, ${rupees(heard)} or ${rupees(other)}?`,
      `आपने दाम ${heard} रुपये बताया। सही दाम कौन सा है, ${heard} या ${other}?`,
    ),
  listen: L('Listen. Is this right?', 'सुनिए। क्या यह सही है?'),
  isItRight: L('Is this right?', 'क्या यह सही है?'),
  whatChange: L('What should change? Press the mic and tell us.', 'क्या बदलना है? माइक दबाकर बताइए।'),
  changeUnclear: L('We could not tell what to change. Say it again.', 'समझ नहीं आया कि क्या बदलना है। दोबारा बताइए।'),
  changed: L('Changed.', 'बदल दिया।'),
  nowRight: L('Is it right now?', 'अब सही है?'),
  where: L('Where should it go?', 'इसे कहाँ डालना है?'),
  meesho: L('This is how it will look on Meesho. Press the green button if it is fine.', 'मीशो पर आपकी लिस्टिंग ऐसी दिखेगी। ठीक है तो हरा बटन दबाइए।'),
  done: L('Done. Your listing is ready.', 'आपकी लिस्टिंग तैयार है। बधाई!'),
  savedOffline: L(
    'No network. Your photo and voice are saved on this device. We will finish it when the network is back.',
    'नेटवर्क नहीं है। आपकी फोटो और आवाज़ फोन में सेव हो गई है। नेटवर्क आते ही हम इसे पूरा करेंगे।',
  ),
  backOnline: L('The network is back. Finish your saved listing.', 'नेटवर्क आ गया। आपकी सेव की हुई लिस्टिंग पूरी कीजिए।'),
  listings: (n: number) => L(n === 1 ? '1 saved listing.' : `${n} saved listings.`, `यहाँ आपकी सेव की हुई लिस्टिंग हैं। कुल ${n}।`),
  noListings: L('No listings yet. Add a photo to make the first one.', 'अभी कोई लिस्टिंग नहीं है। फोटो डालकर पहली लिस्टिंग बनाइए।'),
}

const en = {
  heroA: 'Say it once.',
  heroB: 'It’s listed.',
  heroSub: 'One photo and thirty seconds of Hindi become a complete listing for Meesho and WhatsApp.',
  addPhoto: 'Add a photo',
  trySample: 'Try a sample',
  newListing: 'New listing',
  how: 'How it works',
  steps: [
    ['Take a photo', 'One picture of the piece.'],
    ['Talk about it', 'Thirty seconds, in Hindi.'],
    ['Post it', 'WhatsApp or Meesho, one tap.'],
  ],
  listings: 'Listings',
  recent: 'Recent listings',
  viewAll: 'View all',
  noListings: 'Your first listing starts with a photo',
  pendingTitle: 'Saved offline',
  pendingAction: 'Finish it',
  offline: 'Offline',
  stepper: ['Speak', 'Check', 'Review', 'Post'],
  holdToTalk: 'Hold to talk',
  orSpace: 'or hold Space',
  sampleVoice: 'Play sample voice',
  heard: 'What we hear',
  sayLike: 'Say something like',
  youSaid: 'You said',
  changedTag: 'Changed',
  right: 'Yes, correct',
  wrong: 'Change it',
  whatsapp: 'WhatsApp',
  meesho: 'Meesho',
  meeshoPreview: 'Preview on Meesho',
  ok: 'Looks good',
  doneTitle: 'Listing is ready',
  savedTitle: 'Saved on this device',
  back: 'Back',
  close: 'Close',
  share: 'Share',
  delete: 'Delete',
  hindi: 'हिंदी',
  english: 'English',
  days: (n: number): string => (n === 1 ? 'day' : 'days'),
}

const hi: typeof en = {
  heroA: 'एक बार बोलिए।',
  heroB: 'लिस्टिंग तैयार।',
  heroSub: 'एक फोटो और तीस सेकंड की बात से मीशो और व्हाट्सऐप की पूरी लिस्टिंग बनती है।',
  addPhoto: 'फोटो डालिए',
  trySample: 'नमूना देखिए',
  newListing: 'नई लिस्टिंग',
  how: 'कैसे चलता है',
  steps: [
    ['फोटो लीजिए', 'सामान की एक फोटो।'],
    ['बोलकर बताइए', 'तीस सेकंड, हिंदी में।'],
    ['डाल दीजिए', 'व्हाट्सऐप या मीशो पर।'],
  ],
  listings: 'लिस्टिंग',
  recent: 'मेरी लिस्टिंग',
  viewAll: 'सब देखिए',
  noListings: 'पहली लिस्टिंग एक फोटो से शुरू होती है',
  pendingTitle: 'अधूरी लिस्टिंग',
  pendingAction: 'पूरा कीजिए',
  offline: 'नेटवर्क नहीं है',
  stepper: ['बोलिए', 'जाँचिए', 'सुनिए', 'डालिए'],
  holdToTalk: 'दबाकर बोलिए',
  orSpace: 'या स्पेस दबाकर',
  sampleVoice: 'नमूना आवाज़',
  heard: 'हमने सुना',
  sayLike: 'ऐसे बोलिए',
  youSaid: 'आपने कहा',
  changedTag: 'बदला',
  right: 'सही है',
  wrong: 'बदलना है',
  whatsapp: 'व्हाट्सऐप',
  meesho: 'मीशो',
  meeshoPreview: 'मीशो पर ऐसी दिखेगी',
  ok: 'ठीक है',
  doneTitle: 'लिस्टिंग तैयार है',
  savedTitle: 'फोन में सेव है',
  back: 'वापस',
  close: 'बंद',
  share: 'भेजिए',
  delete: 'हटाइए',
  hindi: 'हिंदी',
  english: 'English',
  days: () => 'दिन',
}

export const UI: Record<Lang, typeof en> = { en, hi }

/** How a field value sounds when the app reads back a change (Hindi) and how it shows. */
export function spoken(fields: Fields, key: FieldKey): Line {
  if (key === 'price') {
    const n = fields.price.value ?? 0
    return L(rupees(n), `${n} रुपये`)
  }
  if (key === 'days') {
    const n = fields.days.value ?? 0
    return L(`${n} ${en.days(n)}`, `${n} दिन`)
  }
  return L(fields[key].en ?? fields[key].hi ?? '', fields[key].hi ?? '')
}

/** An example of what to say, split where the parser finds each fact. */
export const EXAMPLE_PARTS: (string | [string, FieldKey])[] = [
  ['लाल', 'colour'], ' ', ['चंदेरी', 'origin'], ' ', ['साड़ी', 'product_type'], ' है, ', ['सिल्क कॉटन', 'fabric'],
  ' की, ', ['हाथ से बुनी', 'technique'], '। ', ['पाँच दिन', 'days'], ' लगे, दाम ', ['पच्चीस सौ रुपये', 'price'], '।',
]
export const EXAMPLE = EXAMPLE_PARTS.map((p) => (typeof p === 'string' ? p : p[0])).join('')

/** Sample sentences for the demo button, one for each thing the app can ask. */
export const SAMPLE = {
  describe:
    'यह चंदेरी की सिल्क कॉटन साड़ी है, लाल रंग की। हाथ से बुनी है, इस पर ज़री बॉर्डर और बूटी है। बनाने में पांच दिन लगे।',
  field: {
    product_type: 'यह साड़ी है',
    fabric: 'सिल्क कॉटन',
    technique: 'हाथ से बुनी है',
    colour: 'लाल रंग',
    price: 'ढाई सौ रुपये',
    motif: 'ज़री बॉर्डर और बूटी',
    days: 'पांच दिन',
    origin: 'चंदेरी',
    extras: 'साथ में ब्लाउज़ पीस है',
  } as Record<FieldKey, string>,
  price: 'पच्चीस सौ',
  change: 'नहीं, दाम तीन हज़ार कर दो',
}
