import {
  AudienceSection,
  CtaSection,
  DistrictsSection,
  HeroSection,
  HowItWorksSection,
  TradesSection,
} from '@/features/landing';

// Landing pública: cualquiera puede mirar; para publicar o contactar hay que registrarse.
export default function HomePage() {
  return (
    <>
      <HeroSection />
      <AudienceSection />
      <TradesSection />
      <HowItWorksSection />
      <DistrictsSection />
      <CtaSection />
    </>
  );
}
