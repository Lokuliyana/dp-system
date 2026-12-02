"use client";

import { useState, useMemo } from "react";
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns";
import { BarChart3, Loader2, Users } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useGrades } from "@/hooks/useGrades";
import { useAttendanceStats } from "@/hooks/useAttendance";
import { cn } from "@/lib/utils";

type ReportRange = "today" | "week" | "month";

export function MobileReportsView() {
  const [range, setRange] = useState<ReportRange>("today");

  const { startDate, endDate, rangeLabel } = useMemo(() => {
    const now = new Date();
    if (range === "week") {
      const start = startOfWeek(now, { weekStartsOn: 0 });
      const end = endOfWeek(now, { weekStartsOn: 0 });
      return {
        startDate: format(start, "yyyy-MM-dd"),
        endDate: format(end, "yyyy-MM-dd"),
        rangeLabel: `${format(start, "MMM d")} – ${format(end, "MMM d")}`,
      };
    }
    if (range === "month") {
      const start = startOfMonth(now);
      const end = endOfMonth(now);
      return {
        startDate: format(start, "yyyy-MM-dd"),
        endDate: format(end, "yyyy-MM-dd"),
        rangeLabel: format(now, "MMMM yyyy"),
      };
    }
    const todayStr = format(now, "yyyy-MM-dd");
    return {
      startDate: todayStr,
      endDate: todayStr,
      rangeLabel: format(now, "EEE, MMM d, yyyy"),
    };
  }, [range]);

  const { data: grades = [], isLoading: isLoadingGrades } = useGrades();
  const { data: stats = [], isLoading: isLoadingStats } = useAttendanceStats(startDate, endDate);

  const sortedGrades = useMemo(
    () => [...grades].sort((a, b) => (a.level ?? 0) - (b.level ?? 0)),
    [grades]
  );

  const overall = useMemo(() => {
    const present = stats.reduce((acc, s) => acc + (s.present || 0), 0);
    const absent = stats.reduce((acc, s) => acc + (s.absent || 0), 0);
    const total = stats.reduce((acc, s) => acc + (s.total || 0), 0);
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent, total, rate };
  }, [stats]);

  const gradeBreakdown = useMemo(() => {
    return sortedGrades.map((grade) => {
      const records = stats.filter((s) => s.gradeId === grade.id);
      const present = records.reduce((acc, r) => acc + (r.present || 0), 0);
      const absent = records.reduce((acc, r) => acc + (r.absent || 0), 0);
      const total = records.reduce((acc, r) => acc + (r.total || 0), 0);
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
      return {
        ...grade,
        present,
        absent,
        total,
        percentage,
      };
    });
  }, [sortedGrades, stats]);

  const isLoading = isLoadingGrades || isLoadingStats;

  return (
    <div className="flex flex-col min-h-full w-full max-w-full min-w-0 overflow-x-hidden bg-slate-50 pb-6">
      {/* Sticky Range Selector */}
      <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md px-3 py-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            <h1 className="text-sm font-bold text-slate-900">Attendance Reports</h1>
          </div>
          <span className="text-[11px] font-medium text-slate-500">{rangeLabel}</span>
        </div>

        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
          {(
            [
              { id: "today", label: "Today" },
              { id: "week", label: "This Week" },
              { id: "month", label: "This Month" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRange(item.id)}
              className={cn(
                "rounded-lg py-1.5 text-xs font-semibold transition-all",
                range === item.id
                  ? "bg-white text-primary shadow-xs"
                  : "text-slate-600"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3 space-y-3">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-xs font-medium text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Loading report data...</span>
          </div>
        ) : (
          <>
            {/* Overall Summary Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Overall Attendance
                  </p>
                  <p className="text-2xl font-black text-slate-900 mt-0.5">
                    {overall.rate}%
                  </p>
                </div>
                <Badge variant={overall.rate >= 75 ? "default" : "destructive"}>
                  {overall.total} Marked
                </Badge>
              </div>

              <Progress value={overall.rate} className="h-2" />

              <div className="grid grid-cols-2 gap-2 text-center pt-1">
                <div className="rounded-xl bg-emerald-50 p-2.5">
                  <p className="text-lg font-bold text-emerald-700">{overall.present}</p>
                  <p className="text-[10px] font-semibold uppercase text-emerald-600">Present</p>
                </div>
                <div className="rounded-xl bg-rose-50 p-2.5">
                  <p className="text-lg font-bold text-rose-700">{overall.absent}</p>
                  <p className="text-[10px] font-semibold uppercase text-rose-600">Absent</p>
                </div>
              </div>
            </div>

            {/* Grade Breakdown */}
            <div className="space-y-2">
              <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                By Grade
              </h2>

              {gradeBreakdown.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white py-10 px-4 text-center">
                  <Users className="h-8 w-8 text-slate-300 mb-2" />
                  <p className="text-sm font-semibold text-slate-700">No grades found</p>
                </div>
              ) : (
                gradeBreakdown.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {g.nameEn || g.nameSi}
                      </span>
                      <Badge
                        variant={g.total === 0 ? "secondary" : g.percentage >= 75 ? "default" : "destructive"}
                        className="text-[11px]"
                      >
                        {g.total === 0 ? "No Data" : `${g.percentage}%`}
                      </Badge>
                    </div>

                    <Progress value={g.percentage} className="h-1.5" />

                    <div className="grid grid-cols-2 gap-2 text-center text-xs">
                      <div className="rounded-lg bg-slate-50 py-1.5">
                        <span className="font-bold text-emerald-700">{g.present}</span>{" "}
                        <span className="text-slate-500">Present</span>
                      </div>
                      <div className="rounded-lg bg-slate-50 py-1.5">
                        <span className="font-bold text-rose-700">{g.absent}</span>{" "}
                        <span className="text-slate-500">Absent</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
