import { expect, it } from "vitest";
import { directReel } from "@/lib/director";
import type { StoryId } from "@/lib/stories/catalog";

/** A letter can be written in any of these. The reel that comes back is in Hindi. */
const LETTERS: [language: string, day: string, story: StoryId][] = [
  ["Hindi", "भाई ने फिर लेक्चर दिया, ख़ुद तीन सब्जेक्ट में फ़ेल है", "bhai"],
  ["Bengali", "আজ মাইনে পেলাম, আর সন্ধ্যার মধ্যেই ইএমআই আর ভাড়ায় সব শেষ", "poos"],
  ["Tamil", "இன்று சம்பளம் வந்தது, மாலைக்குள் கடன் தவணையில் எல்லாம் போய்விட்டது", "poos"],
  ["Telugu", "నా మొదటి జీతంతో అమ్మమ్మకి కళ్ళజోడు కొన్నాను", "idgah"],
  [
    "Marathi",
    "ट्रॅफिक पोलिसाने लाच मागितली, मी नकार दिला आणि पूर्ण दंड भरला",
    "daroga",
  ],
  ["Gujarati", "ટ્રાફિક પોલીસે લાંચ માંગી, મેં ના પાડી અને આખો દંડ ભર્યો", "daroga"],
  ["Kannada", "ನನ್ನ ಮೊದಲ ಸಂಬಳದಲ್ಲಿ ಅಜ್ಜಿಗೆ ಕನ್ನಡಕ ತಂದುಕೊಟ್ಟೆ", "idgah"],
  ["Malayalam", "ആദ്യ ശമ്പളം കൊണ്ട് അമ്മൂമ്മയ്ക്ക് കണ്ണട വാങ്ങിക്കൊടുത്തു", "idgah"],
  ["Punjabi", "ਵਿਆਹ ਵਿੱਚ ਗਏ, ਖਾਣਾ ਖ਼ਤਮ ਹੋ ਗਿਆ ਤੇ ਸਾਨੂੰ ਕਿਸੇ ਨੇ ਪੁੱਛਿਆ ਵੀ ਨਹੀਂ", "kaki"],
  ["Odia", "ଆଜି ଦରମା ଆସିଲା, ସନ୍ଧ୍ୟା ସୁଦ୍ଧା ଇଏମଆଇ ଆଉ ଭଡ଼ାରେ ସବୁ ଚାଲିଗଲା", "poos"],
  ["Urdu", "دوست کی گاڑی میں فوٹو ڈالی اور سب کو کہا کہ میری ہے", "nasha"],
];

it.each(LETTERS)(
  "reads a letter in %s",
  { timeout: 30_000 },
  async (_, day, story) => {
    const events = [];
    for await (const event of directReel(day)) events.push(event);
    const [first, ...voices] = events;
    if (first.type !== "script") throw new Error(JSON.stringify(first));
    expect(first.script.story).toBe(story);
    expect(first.script.lines.day.join(" ")).toMatch(
      /^[\u0900-\u097F\s\p{P}]+$/u,
    );
    expect(voices).toHaveLength(4);
  },
);
