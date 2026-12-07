import Header from "./components/layout/Header";
import Hero from "./components/landing/Hero";
import Features from "./components/landing/Features";
import WhoWeServe from "./components/landing/WhoWeServe";
import LandingMarketplaceSections from "./components/landing/LandingMarketplaceSections";
import CTABanner from "./components/landing/CTABanner";
import FAQ from "./components/landing/FAQ";
import Footer from "./components/layout/Footer";

export default function Home() {
  return (
    <main className="min-h-screen w-full bg-white">
      <Header />
      <Hero />
      <Features />
      <WhoWeServe />
      <LandingMarketplaceSections />
      <CTABanner />
      <FAQ />
      <Footer />
    </main>
  );
}
