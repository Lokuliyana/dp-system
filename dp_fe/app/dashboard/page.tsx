"use client";

import { PageContainer, ImprovedDashboard } from "@/components/reusable";
import { MobileHomeView } from "@/components/layout/mobile-home-view";
import { useIsMobile } from "@/hooks/use-mobile";

export default function DashboardPage() {
  const isMobile = useIsMobile();

  if (isMobile) {
    return <MobileHomeView />;
  }

  return (
    <PageContainer variant="fluid" className="h-full p-0 flex flex-col">
      <ImprovedDashboard />
    </PageContainer>
  );
}
