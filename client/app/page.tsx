
import HeroSection from "@/components/home/hero-section";
import WasteCategoriesSection from "@/components/home/waste-categories-section";
import WhyChooseUsSection from "@/components/home/why-choose-us-section";
import HowItWorksSection from "@/components/home/how-it-works-section";
import RecyclingAwarenessSection from "@/components/home/recycling-awareness-section";
import FinalCTASection from "@/components/home/final-cta-section";
import WhoWeServeSection from "@/components/home/who-we-serve-section";
import EnvironmentalImpactSection from "@/components/home/environmental-impact-section";

export default function Home() {
  return (
    <>
      <HeroSection />
      <WasteCategoriesSection />
      <WhyChooseUsSection />
      <HowItWorksSection />
      <RecyclingAwarenessSection />
      <WhoWeServeSection />
      <EnvironmentalImpactSection />
      <FinalCTASection />
    </>
  );
}
