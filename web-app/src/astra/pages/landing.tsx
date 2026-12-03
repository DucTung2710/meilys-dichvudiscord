import { Navbar } from "@/astra/components/landing/Navbar";
import { Hero } from "@/astra/components/landing/Hero";
import { HowItWorks } from "@/astra/components/landing/HowItWorks";
import { BentoFeatures } from "@/astra/components/landing/BentoFeatures";
import { BeforeAfterShowcase } from "@/astra/components/landing/BeforeAfterShowcase";
import { PricingTeaser } from "@/astra/components/landing/PricingTeaser";
import { FaqSection } from "@/astra/components/landing/FaqSection";
import { Footer } from "@/astra/components/landing/Footer";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <BentoFeatures />
        <BeforeAfterShowcase />
        <PricingTeaser />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
}
