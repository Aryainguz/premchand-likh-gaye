import type { Metadata, Viewport } from "next";
import { REMEMBER_LANGUAGE } from "@/components/language/use-language";
import { Nav } from "@/components/nav/nav";
import { AUTHOR, SITE_NAME, SITE_NAME_HINDI, SITE_URL } from "@/lib/site";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | ${SITE_NAME_HINDI}`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Munshi ji is an AI companion made of paper who knows Premchand’s stories by heart. Tell him about your day and he answers aloud in Hindi, with a story, some courage, or a reel with you in it.",
  applicationName: SITE_NAME,
  authors: [{ name: AUTHOR.name, url: AUTHOR.url }],
  creator: AUTHOR.name,
  openGraph: { siteName: SITE_NAME, locale: "en_IN", type: "website" },
  twitter: { card: "summary_large_image", creator: AUTHOR.x },
  robots: { index: true, follow: true, "max-image-preview": "large" },
};

export const viewport: Viewport = { themeColor: "#b7c1ff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-lang="en"
      data-scroll-behavior="smooth"
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a constant from our own code */}
        <script dangerouslySetInnerHTML={{ __html: REMEMBER_LANGUAGE }} />
      </head>
      <body>
        <Nav />
        {children}
      </body>
    </html>
  );
}
