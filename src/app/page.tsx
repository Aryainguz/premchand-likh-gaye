import type { Metadata } from "next";
import { Backstage } from "@/components/backstage/backstage";
import { Footer } from "@/components/footer/footer";
import { Hero } from "@/components/hero/hero";
import { Questions } from "@/components/questions/questions";
import { SameFaces } from "@/components/same-faces/same-faces";
import { Shelf } from "@/components/shelf/shelf";
import { StructuredData, website } from "@/components/structured-data";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <StructuredData data={website()} />
      <main>
        <Hero />
        <SameFaces />
        <Shelf />
        <Backstage />
        <Questions />
      </main>
      <Footer />
    </>
  );
}
