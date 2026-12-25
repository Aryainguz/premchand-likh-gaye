import { expect, it } from "vitest";
import { readDay } from "@/lib/director/read-day";
import type { Role } from "@/lib/reel/vocabulary";

/** Whoever writes the letter is on stage as themselves, not as the person they complain about. */
it.each<[day: string, hero: Role[]]>([
  ["बॉस ने शुक्रवार रात को बोला, बस छोटा सा काम है।", ["man", "woman"]],
  ["boss ne friday shaam ko bola ek chhota sa kaam hai", ["man", "woman"]],
  ["मम्मी ने आज फिर शादी की बात छेड़ी", ["man", "woman"]],
  ["भाई ने फिर लेक्चर दिया, ख़ुद तीन सब्जेक्ट में फ़ेल है", ["man", "woman", "kid"]],
  ["ट्रैफ़िक पुलिस वाले ने रिश्वत माँगी, मैंने मना कर दिया", ["man", "woman"]],
  ["दादी के लिए पहली कमाई से चश्मा लिया", ["man", "woman"]],
  ["स्विगी वाला मेरा खाना किसी और को दे आया", ["man", "woman"]],
  ["मैं आज ऑफ़िस देर से पहुँची, बॉस ने सबके सामने सुनाया", ["woman"]],
  ["आज स्कूल में टीचर ने मुझे क्लास से बाहर निकाल दिया", ["kid", "man"]],
  ["मेरी बेटी आज पहली बार स्कूल गई, मैं गेट पर रो पड़ी", ["mother", "woman"]],
  ["आज बारिश में बीस ऑर्डर डिलीवर किए, एक ने भी टिप नहीं दी", ["rider"]],
  [
    "मेरी टीम में आज तीन लोगों ने इस्तीफ़ा दे दिया, अब मैनेजर मैं ही अकेला बचा",
    ["boss", "man"],
  ],
])("%s", { timeout: 20_000 }, async (day, heroes) => {
  expect(heroes).toContain((await readDay(day)).scene.hero);
});
