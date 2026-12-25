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
    "What happened to you today? Post Premchand a letter. He replies with a reel: you are in it, and so is the story he wrote about it a hundred years ago.",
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
