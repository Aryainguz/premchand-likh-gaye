import type { Font } from "@/lib/reel/stage";

const HINDI = "प्रेमचंद १२";

/** The page's own fonts, by the names next/font gave them, ready for a canvas. */
export async function stageFonts(): Promise<{ sign: Font; caption: Font }> {
  const style = getComputedStyle(document.documentElement);
  const fonts = {
    sign: { family: style.getPropertyValue("--font-sign"), weight: 400 },
    caption: { family: style.getPropertyValue("--font-body"), weight: 700 },
  };
  await Promise.all(
    Object.values(fonts).map(({ family, weight }) =>
      document.fonts.load(`${weight} 80px ${family}`, HINDI),
    ),
  );
  return fonts;
}
