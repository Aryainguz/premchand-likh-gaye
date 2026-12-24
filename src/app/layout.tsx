import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "प्रेमचंद पहले ही लिख गए",
  description: "अपना आज बताइए। प्रेमचंद की वही कहानी, काग़ज़ के थिएटर में।",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="hi">
      <body>{children}</body>
    </html>
  );
}
