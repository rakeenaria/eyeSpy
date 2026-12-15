import { DashboardClient } from '@/components/dashboard/DashboardClient';
import { LandingHero } from '@/components/landing/LandingHero';

export default function HomePage() {
  return (
    <>
      <LandingHero />
      <DashboardClient />
    </>
  );
}
