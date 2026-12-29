import { setRequestLocale } from "next-intl/server";

import { Bento } from "@/components/sections/bento";
import { BuilderDemo } from "@/components/sections/builder-demo";
import { Comparison } from "@/components/sections/comparison";
import { Faq } from "@/components/sections/faq";
import { FeatureRows } from "@/components/sections/feature-rows";
import { FinalCta } from "@/components/sections/final-cta";
import { Footer } from "@/components/sections/footer";
import { Hero } from "@/components/sections/hero";
import { Navbar } from "@/components/sections/navbar";
import { PaymentsStrip } from "@/components/sections/payments-strip";
import { Pricing } from "@/components/sections/pricing";
import { Steps } from "@/components/sections/steps";
import { Templates } from "@/components/sections/templates";
import { Reveal } from "@/components/ui/reveal";
import type { Locale } from "@/i18n/routing";

export const revalidate = 300;

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  return (
    <>
      <Navbar locale={locale} />
      <main>
        <Hero />
        <PaymentsStrip />
        <Bento />
        <BuilderDemo />
        <Templates locale={locale} />
        <FeatureRows />
        <Steps />
        <Comparison />
        <Pricing locale={locale} />
        <Faq locale={locale} page="home" />
        <FinalCta />
      </main>
      <Footer locale={locale} />
      <Reveal />
    </>
  );
}
