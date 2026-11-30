import { Suspense } from 'react';
import {
  AudienceSection,
  CtaSection,
  DistrictsSection,
  HeroSection,
  HowItWorksSection,
  TradesSection,
} from '@/features/landing';
import { RecentPostsSection } from '@/features/posts/server';

// Landing pública: cualquiera puede mirar; para publicar o contactar hay que registrarse.
export default function HomePage() {
  return (
    <>
      <HeroSection />
      <AudienceSection />
      {/* Lee la zona (cookie) y los avisos: llega en streaming, sin frenar el resto de la página. */}
      <Suspense>
        <RecentPostsSection />
      </Suspense>
      <TradesSection />
      <HowItWorksSection />
      <DistrictsSection />
      <CtaSection />
    </>
  );
}
