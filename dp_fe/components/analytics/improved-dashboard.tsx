"use client";

import Link from "next/link";
import { useState, useMemo } from "react";
import {
  Users,
  Trophy,
  Award,
  TrendingUp,
  Calendar,
  CalendarCheck,
  FileEdit,
  ArrowRight,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import {
  Tabs,
  TabsList,
  TabsTrigger,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Button,
} from "@/components/ui";
import { usePermission } from "@/hooks/usePermission";
import { useDashboard } from "@/hooks/useDashboard";
import { useHouses } from "@/hooks/useHouses";
import { cn } from "@/lib/utils";

export function ImprovedDashboard() {
  const { can } = usePermission();
  const { data: dashboard, isLoading: isDashboardLoading } = useDashboard();
  const { data: houses, isLoading: isHousesLoading } = useHouses();
  const [selectedSectionId, setSelectedSectionId] = useState<string>("all");

  const gradePerfData = useMemo(() => {
    const allGrades = Array.isArray(dashboard?.gradePerformance)
      ? dashboard.gradePerformance
      : [];
    const filtered =
      selectedSectionId === "all"
        ? allGrades
        : allGrades.filter((g: any) => g.sectionId === selectedSectionId);

    return filtered.map((g: any) => ({
      grade: g.gradeNameSi || g.gradeNameEn,
      marks: Math.round(g.avgMark || 0),
      attendance: Math.round(g.avgAttendance || 0),
    }));
  }, [dashboard, selectedSectionId]);

  const isLoading = isDashboardLoading || isHousesLoading;
  const attendanceAvg = Math.round(dashboard?.attendanceAvg || 0);

  const stats = [
    {
      title: "Total Students",
      value: String(dashboard?.studentCount || 0),
      subtitle: "Active learners",
      href: "/students",
      icon: Users,
      accent: "bg-blue-50 text-blue-600 border-blue-100",
      permission: "student.student.read",
    },
    {
      title: "Teaching Staff",
      value: String(dashboard?.staffCount || 0),
      subtitle: "Registered staff",
      href: "/staff",
      icon: Award,
      accent: "bg-slate-100 text-slate-700 border-slate-200",
      permission: "staff.teacher.read",
    },
    {
      title: "Attendance (30d)",
      value: `${attendanceAvg}%`,
      subtitle: "Average presence rate",
      href: "/attendance",
      icon: TrendingUp,
      accent: "bg-emerald-50 text-emerald-600 border-emerald-100",
      permission: "student.attendance.read",
    },
    {
      title: "Competitions",
      value: String(dashboard?.competitionCount || 0),
      subtitle: "This academic year",
      href: "/house-meets",
      icon: Trophy,
      accent: "bg-amber-50 text-amber-600 border-amber-100",
      permission: "housemeets.competition.read",
    },
  ];

  const quickActions = [
    {
      label: "Mark Attendance",
      description: "Record daily grade attendance",
      href: "/attendance/mark",
      icon: CalendarCheck,
      permission: "student.attendance.create",
    },
    {
      label: "Enter Exam Marks",
      description: "Type marks like a spreadsheet",
      href: "/exams/mark",
      icon: FileEdit,
      permission: "student.exam_result.update",
    },
    {
      label: "Student Directory",
      description: "Browse grades & quick edit",
      href: "/students",
      icon: Users,
      permission: "student.student.read",
    },
    {
      label: "House Meets",
      description: "Standings & competition results",
      href: "/house-meets",
      icon: Trophy,
      permission: "housemeets.house.read",
    },
  ].filter((a) => !a.permission || can(a.permission));

  const houseLeaderboard = (dashboard?.housePoints || []).map((h: any) => ({
    ...h,
    name:
      houses?.find((house: any) => house.id === h.houseId)?.nameEn ||
      "Unknown House",
  }));

  return (
    <div className="h-full overflow-y-auto pb-10">
      <div className="space-y-6 p-6 max-w-7xl mx-auto">
        {/* Header & Section Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Sri Ananda Overview
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Quick access to daily tasks, grade performance, and house standings.
            </p>
          </div>

          {!isLoading && (dashboard?.sections?.length || 0) > 0 && (
            <Tabs
              value={selectedSectionId}
              onValueChange={setSelectedSectionId}
              className="w-full md:w-auto"
            >
              <TabsList className="bg-slate-100 border border-slate-200 p-1">
                <TabsTrigger value="all" className="text-xs font-semibold">
                  All Sections
                </TabsTrigger>
                {dashboard?.sections?.map((sec: any) => (
                  <TabsTrigger
                    key={sec.id}
                    value={sec.id}
                    className="text-xs font-semibold"
                  >
                    {sec.nameEn}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}
        </div>

        {/* Quick Actions Bar */}
        {quickActions.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group flex items-center justify-between p-4 rounded-xl border border-slate-200/80 bg-white shadow-sm hover:border-primary hover:shadow-md transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2.5 rounded-lg bg-primary/10 text-primary shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 group-hover:text-primary transition-colors truncate">
                        {action.label}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {action.description}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                </Link>
              );
            })}
          </div>
        )}

        {isLoading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse bg-white rounded-xl border border-slate-200"
                />
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 h-[380px] animate-pulse bg-white rounded-xl border border-slate-200" />
              <div className="h-[380px] animate-pulse bg-white rounded-xl border border-slate-200" />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Columns: KPI Cards + Grade Performance Chart */}
            <div className="lg:col-span-2 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {stats
                  .filter((s) => !s.permission || can(s.permission))
                  .map((stat) => {
                    const Icon = stat.icon;
                    return (
                      <Link key={stat.title} href={stat.href} className="block group">
                        <Card className="h-full border-slate-200/80 shadow-sm bg-white rounded-xl hover:border-slate-300 transition-colors">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-slate-500">
                                {stat.title}
                              </span>
                              <div className={cn("p-2 rounded-lg border", stat.accent)}>
                                <Icon className="h-4 w-4" />
                              </div>
                            </div>
                            <p className="mt-2 text-2xl font-bold text-slate-900 tracking-tight">
                              {stat.value}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {stat.subtitle}
                            </p>
                          </CardContent>
                        </Card>
                      </Link>
                    );
                  })}
              </div>

              <Card className="border-slate-200/80 shadow-sm bg-white rounded-xl">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base font-semibold text-slate-900">
                        Grade Performance: Marks vs. Attendance
                      </CardTitle>
                      <CardDescription>
                        Average exam marks and attendance percentage by grade
                      </CardDescription>
                    </div>
                    <div className="flex gap-4 text-xs font-medium text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <div className="h-2.5 w-2.5 rounded-sm bg-indigo-600" />
                        Avg Marks
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                        Attendance %
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-[340px] w-full mt-2">
                    {gradePerfData.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-sm text-slate-400">
                        No grade performance data available for this section.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={gradePerfData}
                          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#f1f5f9"
                          />
                          <XAxis
                            dataKey="grade"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 12, fill: "#334155", fontWeight: 600 }}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 11, fill: "#64748b" }}
                            domain={[0, 100]}
                          />
                          <Tooltip
                            cursor={{ fill: "#f8fafc" }}
                            contentStyle={{
                              borderRadius: "8px",
                              border: "1px solid #e2e8f0",
                              boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.05)",
                            }}
                          />
                          <Bar
                            dataKey="marks"
                            fill="#4f46e5"
                            name="Avg Mark"
                            radius={[4, 4, 0, 0]}
                            barSize={20}
                          />
                          <Bar
                            dataKey="attendance"
                            fill="#10b981"
                            name="Avg Attendance %"
                            radius={[4, 4, 0, 0]}
                            barSize={20}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column: House Standings & Upcoming Schedule */}
            <div className="space-y-6">
              <Card className="border-slate-200/80 shadow-sm bg-white rounded-xl overflow-hidden">
                <CardHeader className="border-b border-slate-100 py-3.5 px-4 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-amber-500" />
                    House Standings
                  </CardTitle>
                  <Button asChild variant="ghost" size="sm" className="h-7 text-xs px-2">
                    <Link href="/house-meets">View All</Link>
                  </Button>
                </CardHeader>
                <CardContent className="p-0">
                  {houseLeaderboard.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-8">
                      No house points recorded yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {houseLeaderboard.map((house: any, idx: number) => (
                        <div
                          key={house.houseId}
                          className="px-4 py-3 flex items-center justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={cn(
                                "w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold",
                                idx === 0
                                  ? "bg-amber-100 text-amber-800"
                                  : idx === 1
                                  ? "bg-slate-200 text-slate-700"
                                  : idx === 2
                                  ? "bg-orange-100 text-orange-800"
                                  : "bg-slate-100 text-slate-500"
                              )}
                            >
                              {idx + 1}
                            </span>
                            <span className="text-sm font-medium text-slate-900">
                              {house.name}
                            </span>
                          </div>
                          <span className="text-sm font-bold text-slate-900">
                            {house.points} pts
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-slate-200/80 shadow-sm bg-white rounded-xl overflow-hidden">
                <CardHeader className="border-b border-slate-100 py-3.5 px-4 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-blue-600" />
                    Upcoming Schedule
                  </CardTitle>
                  <Button asChild variant="ghost" size="sm" className="h-7 text-xs px-2">
                    <Link href="/calendar">Calendar</Link>
                  </Button>
                </CardHeader>
                <CardContent className="p-4 space-y-4 max-h-[360px] overflow-y-auto">
                  {(dashboard?.specialDays?.length || 0) > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-orange-600">
                        Holidays & Special Days
                      </p>
                      {dashboard?.specialDays?.map((day: any) => (
                        <div
                          key={day._id}
                          className="flex items-center gap-3 p-2.5 rounded-lg bg-orange-50/70 border border-orange-100"
                        >
                          <div className="flex flex-col items-center justify-center min-w-[38px] h-9 rounded-md bg-white border border-orange-100 font-bold">
                            <span className="text-[10px] text-orange-500 leading-none">
                              {new Date(day.date).toLocaleString("default", {
                                month: "short",
                              })}
                            </span>
                            <span className="text-xs text-orange-700">
                              {new Date(day.date).getDate()}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 truncate">
                              {day.label}
                            </p>
                            <p className="text-[11px] text-orange-600">{day.type}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <p className="text-xs font-semibold text-slate-500">
                      Upcoming Events
                    </p>
                    {dashboard?.upcomingEvents?.map((event: any) => (
                      <div
                        key={event._id}
                        className="pl-3 border-l-2 border-slate-200 py-0.5"
                      >
                        <p className="text-xs font-semibold text-slate-800">
                          {event.nameEn}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {new Date(event.date).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                          })}{" "}
                          • {event.eventType}
                        </p>
                      </div>
                    ))}
                    {(!dashboard?.upcomingEvents ||
                      dashboard.upcomingEvents.length === 0) && (
                      <p className="text-xs text-slate-400 py-2">
                        No upcoming events scheduled.
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
