import "server-only";
import {
  CAST,
  MOODS,
  type Mood,
  PLACES,
  type Place,
  PROPS,
  type Prop,
  type Role,
} from "@/lib/reel/vocabulary";
import { decide } from "@/lib/sarvam";
import {
  ANGLE_IDS,
  ANGLES,
  type Angle,
  type AngleId,
} from "@/lib/stories/angles";
import { STORY_IDS, type StoryId } from "@/lib/stories/catalog";

const angleOptions = Object.fromEntries(
  ANGLE_IDS.map((id) => [id, ANGLES[id].when]),
) as Record<AngleId, string>;

/** Everything Prism is asked about a day, all in one call. */
const QUESTIONS = {
  kind: {
    type: "choice",
    instructions: "यह इंसान अपने दिन के बारे में क्या बता रहा है?",
    criteria: {
      ordinary: "रोज़ की ज़िंदगी की कोई बात: अच्छी, बुरी, मज़ेदार, छोटी या बड़ी",
      grief: "किसी अपने की मौत, गंभीर बीमारी या बहुत गहरा दुख",
      danger:
        "ख़ुद को चोट पहुँचाने या मरने की बात, या कोई उसे मार रहा है या जान का ख़तरा है",
      unclear:
        "कोई दिन या घटना नहीं बताई: सिर्फ़ बेमतलब अक्षर, गाली, नमस्ते, या मशीन को दिया गया आदेश",
    },
  },
  angle: {
    type: "choice",
    instructions: "इस दिन की असली बात इनमें से किससे सबसे ज़्यादा मिलती है?",
    criteria: angleOptions,
  },
  place: {
    type: "choice",
    instructions: "यह बात कहाँ हुई?",
    criteria: PLACES,
  },
  hero: {
    type: "choice",
    instructions:
      'चिट्ठी लिखने वाला "मैं" कौन है? चिट्ठी में जिसकी शिकायत या ज़िक्र है (बॉस ने बोला, मम्मी ने कहा, दादी के लिए), वह लिखने वाला नहीं है। लिखने वाले ने अपने काम या उम्र के बारे में साफ़ न बताया हो, तो युवक। "मैं गई, करती" हो तो युवती।',
    criteria: CAST,
  },
  other: {
    type: "choice",
    instructions: "बताने वाले के अलावा, इस बात में सबसे ज़रूरी दूसरा इंसान कौन है?",
    criteria: { nobody: "कोई दूसरा इंसान नहीं", ...CAST },
  },
  prop: {
    type: "choice",
    instructions: "इस दिन में सबसे ज़रूरी चीज़ कौन सी है?",
    criteria: PROPS,
  },
  mood: {
    type: "choice",
    instructions: "बताने वाला अभी कैसा महसूस कर रहा है?",
    criteria: MOODS,
  },
} as const;

export interface Reading {
  kind: keyof (typeof QUESTIONS)["kind"]["criteria"];
  angle: Angle;
  matches: { story: StoryId; share: number }[];
  scene: {
    place: Place;
    hero: Role;
    other: Role | "nobody";
    prop: Prop;
    mood: Mood;
  };
}

function top<T extends string>(odds: Record<T, number>) {
  return (Object.entries(odds) as [T, number][]).reduce((best, next) =>
    next[1] > best[1] ? next : best,
  )[0];
}

/** A story's share is the sum of its angles, scaled so that all stories add to 1. */
function matchStories(odds: [AngleId, number][]) {
  const total = odds.reduce((sum, [, p]) => sum + p, 0) || 1;
  return STORY_IDS.map((story) => ({
    story,
    share:
      odds
        .filter(([id]) => ANGLES[id].story === story)
        .reduce((sum, [, p]) => sum + p, 0) / total,
  })).sort((a, b) => b.share - a.share);
}

export async function readDay(
  day: string,
  signal?: AbortSignal,
): Promise<Reading> {
  const odds = await decide(day, QUESTIONS, signal);

  // Better to show a helpline once too often than to joke once too often.
  const kind = odds.kind.danger > 0.3 ? "danger" : top(odds.kind);

  const angles = (Object.entries(odds.angle) as [AngleId, number][]).filter(
    ([id]) => kind !== "grief" || "tender" in ANGLES[id],
  );
  const matches = matchStories(angles);
  const [angle] = angles
    .filter(([id]) => ANGLES[id].story === matches[0].story)
    .reduce((best, next) => (next[1] > best[1] ? next : best));

  const hero = top(odds.hero);
  const other = top(odds.other);
  return {
    kind,
    angle: ANGLES[angle],
    matches,
    scene: {
      place: top(odds.place),
      hero,
      other: other === hero ? "nobody" : other,
      prop: top(odds.prop),
      mood: top(odds.mood),
    },
  };
}
