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
    <PageContainer variant="fluid">
      <ImprovedDashboard />
    </PageContainer>
  );
}
