/**
 * The words a scene can be made of. Sarvam Prism chooses from these lists, the kit
 * builder draws exactly these cut-outs, and the stage knows how to place each one.
 * The Hindi beside each word is what Prism reads.
 */

export const PLACES = {
  home: "घर का कमरा",
  office: "दफ़्तर",
  classroom: "स्कूल या कॉलेज की कक्षा",
  road: "शहर की सड़क, ट्रैफ़िक",
  bazaar: "बाज़ार, दुकान, मेला",
  party: "शादी या पार्टी, रोशनी की झालर",
  village: "गाँव, दिन",
  night: "खुला आसमान, रात",
} as const;

export const CAST = {
  man: "युवक",
  woman: "युवती",
  kid: "छोटा बच्चा",
  mother: "माँ, चाची, पड़ोसन",
  father: "पिता, चाचा, पड़ोसी",
  boss: "बॉस, मैनेजर, अफ़सर, टीचर",
  elder: "दादी, नानी",
  rider: "डिलीवरी वाला, ड्राइवर",
} as const;

export const MOODS = {
  calm: "शांत",
  happy: "ख़ुश",
  sad: "उदास",
  worried: "परेशान",
  angry: "ग़ुस्सा",
  shocked: "हैरान",
  sleepy: "थका हुआ, नींद में",
  proud: "इतराता हुआ",
} as const;

export const ACTS = {
  stand: "खड़ा है",
  walk: "चलकर आता है",
  run: "भागता है",
  jump: "उछलता है",
  shake: "काँपता है",
  slump: "थककर झुक जाता है",
  dance: "नाचता है",
  point: "उँगली दिखाता है",
} as const;

export const PROPS = {
  none: "कुछ नहीं",
  phone: "फ़ोन",
  laptop: "लैपटॉप",
  money: "नोट, सैलरी",
  coin: "सिक्का, छुट्टे पैसे",
  bill: "बिल, रसीद, किराया",
  clock: "घड़ी, देर",
  tea: "चाय",
  food: "खाना, थाली",
  gift: "तोहफ़ा",
  parcel: "पार्सल, डिलीवरी का डिब्बा",
  book: "किताब, पढ़ाई",
  marksheet: "रिज़ल्ट, नंबर",
  key: "चाबी, घर, गाड़ी",
  umbrella: "छाता, बारिश",
  scooter: "स्कूटर, बाइक",
  suitcase: "सूटकेस, सफ़र, घर छोड़ना",
  medicine: "दवा, बीमारी",
  heart: "प्यार",
  brokenheart: "टूटा दिल, ब्रेकअप",
  cake: "केक, जन्मदिन",
  trophy: "जीत, प्रमोशन",
  letter: "चिट्ठी, नोटिस, इस्तीफ़ा",
  cricket: "क्रिकेट, खेल",
} as const;

export type Place = keyof typeof PLACES;
export type Role = keyof typeof CAST;
export type Mood = keyof typeof MOODS;
export type Act = keyof typeof ACTS;
export type Prop = keyof typeof PROPS;

/** Object.keys that remembers which keys. */
export const idsOf = <T extends object>(words: T) =>
  Object.keys(words) as (keyof T & string)[];
