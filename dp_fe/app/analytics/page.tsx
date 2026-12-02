"use client"

import { AnalyticsDashboard } from "@/components/analytics/AnalyticsDashboard"
import { MobileReportsView } from "@/components/analytics/mobile-reports-view"
import { useIsMobile } from "@/hooks/use-mobile"

export default function AnalyticsPage() {
  const isMobile = useIsMobile()

  if (isMobile) {
    return <MobileReportsView />
  }

  return <AnalyticsDashboard />
}

