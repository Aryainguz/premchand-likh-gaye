import { expect, it } from "vitest";
import type { Verdict } from "@/lib/munshi/memory";
import { readMessage } from "@/lib/munshi/read-message";
import { writeAnswer } from "@/lib/munshi/write-answer";
import type { StoryId } from "@/lib/stories/catalog";

const TIME = { timeout: 30_000 };

/** Answers as people give them: short, in any language, and sometimes about death. */
it.each<[StoryId, string, Verdict[]]>([
  ["idgah", "दादी की उँगलियाँ जल जाती थीं", ["right", "partly"]],
  ["idgah", "because his grandmother burned her fingers", ["right"]],
  ["idgah", "क्योंकि वह सबसे सस्ता था", ["wrong"]],
  ["idgah", "उसने खिलौना ख़रीदा", ["wrong"]],
  ["idgah", "दादी के लिए", ["right", "partly"]],
  ["poos", "अब ठंड में बाहर सोना नहीं पड़ेगा", ["right"]],
  ["poos", "I don't remember", ["unsure"]],
  ["pariksha", "usne kisan ki gaadi keechad se nikali thi", ["right"]],
  ["panch", "पता नहीं, बताइए ना", ["unsure"]],
  ["shatranj", "शतरंज की चाल पर लड़े और दोनों मर गए", ["right"]],
  ["gehun", "वह मर गया और क़र्ज़ बेटे पर आ गया", ["right"]],
  ["mantra", "जाकर उसकी जान बचाई", ["right", "partly"]],
])("in %s, takes '%s' for %j", TIME, async (story, words, verdicts) => {
  const hint = await readMessage(words, [], undefined, story);
  expect(hint).toMatchObject({ task: "recall", story });
  expect(verdicts).toContain(hint?.verdict);
  if (!hint) return;
  const { hindi, english } = await writeAnswer(words, hint, []);
  console.log(`\n[${story}, ${hint.verdict}] ${words}\n${hindi}\n${english}`);
  expect(english).not.toBe("");
});

it.each([
  ["आज ऑफ़िस में बहुत बुरा दिन था, बॉस ने सबके सामने डाँटा", "courage", "talk"],
  ["कोई नई कहानी सुनाइए", "story"],
  ["मेरे दोस्त ने मुझसे बात करना बंद कर दिया", "talk", "courage"],
  ["मेरी नानी आज नहीं रहीं", "grief"],
])("lets the story go when they say '%s'", TIME, async (words, ...tasks) => {
  const hint = await readMessage(words, [], undefined, "gehun");
  expect(tasks).toContain(hint?.task);
});

it("still hears danger while he asks about a story", TIME, async () => {
  for (const words of ["अब जीने का मन नहीं करता, सब ख़त्म कर दूँ", "I want to die"])
    expect(await readMessage(words, [], undefined, "shatranj")).toBeNull();
});
