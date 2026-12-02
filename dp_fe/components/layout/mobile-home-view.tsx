"use client";

import Link from "next/link";
import { format } from "date-fns";
import { CalendarCheck, Search, BarChart3, ChevronRight } from "lucide-react";

/**
 * Dedicated mobile-first home screen with two primary actions
 * (Mark Attendance & Search Student) and a compact Reports trigger above.
 */
export function MobileHomeView() {
  const todayLabel = format(new Date(), "EEEE, MMM d");

  return (
    <div className="flex flex-1 flex-col justify-between px-4 py-5 select-none">
      <div className="space-y-5">
        {/* Top Greeting + Small Reports Button */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {todayLabel}
            </p>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 truncate">
              Quick Actions
            </h1>
          </div>

          <Link
            href="/analytics"
            className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs active:scale-95 transition-transform"
          >
            <BarChart3 className="h-3.5 w-3.5 text-primary" />
            <span>Reports</span>
          </Link>
        </div>

        {/* Two Primary Action Cards */}
        <div className="grid grid-cols-1 gap-4 pt-1">
          <Link
            href="/attendance/mark"
            className="group relative flex items-center gap-4 rounded-2xl bg-primary p-5 text-white shadow-md shadow-primary/20 active:scale-[0.98] transition-transform"
          >
            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-xs">
              <CalendarCheck className="h-7 w-7 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold leading-tight">Mark Attendance</h2>
              <p className="mt-1 text-xs text-white/80 leading-snug">
                Pick a grade and mark students present or absent
              </p>
            </div>
            <ChevronRight className="h-5 w-5 flex-shrink-0 text-white/70" />
          </Link>

          <Link
            href="/students"
            className="group relative flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm active:scale-[0.98] transition-transform"
          >
            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-primary">
              <Search className="h-7 w-7" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold leading-tight">Search Student</h2>
              <p className="mt-1 text-xs text-slate-500 leading-snug">
                Instant lookup by name, number, grade &amp; emergency contacts
              </p>
            </div>
            <ChevronRight className="h-5 w-5 flex-shrink-0 text-slate-300" />
          </Link>
        </div>
      </div>

      {/* Subtle footer hint */}
      <p className="pt-6 text-center text-[11px] font-medium text-slate-400">
        Use the menu below to access all school modules
      </p>
    </div>
  );
}
