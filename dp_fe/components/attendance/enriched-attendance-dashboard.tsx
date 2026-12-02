"use client"

import { useState } from "react"
import Link from "next/link"
import { format, subDays } from "date-fns"
import { DateRange } from "react-day-picker"
import {
  CalendarCheck,
  Users,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Phone,
  ArrowUpRight,
  ArrowDownRight,
  History,
  Award,
} from "lucide-react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from "recharts"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AttendanceDatePicker } from "./attendance-date-picker"
import { useAttendanceDashboard } from "@/hooks/useAttendance"
import { cn } from "@/lib/utils"

export function EnrichedAttendanceDashboard() {
  const [date, setDate] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  })

  const startDate = date?.from ? format(date.from, "yyyy-MM-dd") : ""
  const endDate = date?.to ? format(date.to, "yyyy-MM-dd") : startDate

  const { data, isLoading } = useAttendanceDashboard(startDate, endDate)

  const summary = data?.summary || { totalRecords: 0, avgRate: 0 }
  const dailyTrend = data?.dailyTrend || []
  const gradeStats = data?.gradeStats || []
  const interventionList = data?.interventionList || []

  const topGrade =
    gradeStats.length > 0
      ? [...gradeStats].sort((a: any, b: any) => b.rate - a.rate)[0]
      : null

  return (
    <div className="space-y-6 pb-8">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Attendance Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Daily attendance rates, grade comparisons, and frequent-absence alerts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AttendanceDatePicker date={date} setDate={setDate} />
          <Button asChild variant="outline" size="sm" className="h-9 gap-1.5">
            <Link href="/attendance/history">
              <History className="h-4 w-4" />
              History
            </Link>
          </Button>
          <Button asChild size="sm" className="h-9 gap-1.5">
            <Link href="/attendance/mark">
              <CalendarCheck className="h-4 w-4" />
              Mark Attendance
            </Link>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 animate-pulse bg-white rounded-xl border border-slate-200" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-7">
            <div className="lg:col-span-4 h-[360px] animate-pulse bg-white rounded-xl border border-slate-200" />
            <div className="lg:col-span-3 h-[360px] animate-pulse bg-white rounded-xl border border-slate-200" />
          </div>
        </div>
      ) : (
        <>
          {summary.totalRecords === 0 && (
            <Card className="border-slate-200 bg-white shadow-sm">
              <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-slate-100 text-slate-600">
                    <CalendarCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">
                      No attendance records for this date range
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Select a wider date range or start marking attendance for a grade.
                    </p>
                  </div>
                </div>
                <Button asChild size="sm">
                  <Link href="/attendance/mark">Go to Mark Attendance</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Main Stats Grid */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatsCard
              title="Overall Rate"
              value={`${Math.round(summary.avgRate)}%`}
              description="Average attendance in range"
              icon={CalendarCheck}
              trend={summary.avgRate > 0 ? (summary.avgRate >= 85 ? "up" : "down") : undefined}
              accent="blue"
            />
            <StatsCard
              title="Entries Recorded"
              value={summary.totalRecords.toLocaleString()}
              description="Total student records"
              icon={Users}
              accent="slate"
            />
            <StatsCard
              title="Frequent Absences"
              value={interventionList.length}
              description="Students needing follow-up"
              icon={AlertCircle}
              trend={interventionList.length > 0 ? "up" : undefined}
              trendReversed
              accent="red"
            />
            <StatsCard
              title="Highest Grade"
              value={topGrade ? `${Math.round(topGrade.rate)}%` : "—"}
              description={topGrade ? topGrade.gradeName : "No grade data yet"}
              icon={Award}
              accent="emerald"
            />
          </div>

          {/* Charts Section */}
          <div className="grid gap-6 lg:grid-cols-7">
            <Card className="lg:col-span-4 border-slate-200/80 shadow-sm bg-white rounded-xl">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-blue-600" />
                  Daily Attendance Trend
                </CardTitle>
                <CardDescription>Presence percentage over the selected period</CardDescription>
              </CardHeader>
              <CardContent className="h-[320px] pl-2">
                {dailyTrend.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    No trend data available for this range.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dailyTrend}>
                      <defs>
                        <linearGradient id="colorRate" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.18} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="date"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        tickFormatter={(val) => format(new Date(val), "MMM dd")}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        domain={[0, 100]}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                          boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.05)",
                        }}
                        labelFormatter={(val) => format(new Date(val), "EEEE, MMMM dd")}
                      />
                      <Area
                        type="monotone"
                        dataKey="rate"
                        stroke="#2563eb"
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#colorRate)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-3 border-slate-200/80 shadow-sm bg-white rounded-xl">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold text-slate-900">
                  Attendance by Grade
                </CardTitle>
                <CardDescription>Average presence rate per grade</CardDescription>
              </CardHeader>
              <CardContent className="h-[320px] pr-4">
                {gradeStats.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-400">
                    No grade breakdown available.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={gradeStats} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                      <XAxis type="number" domain={[0, 100]} hide />
                      <YAxis
                        dataKey="gradeName"
                        type="category"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fontWeight: 500, fill: "#334155" }}
                        width={85}
                      />
                      <Tooltip
                        cursor={{ fill: "#f8fafc" }}
                        contentStyle={{
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                          boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.05)",
                        }}
                      />
                      <Bar dataKey="rate" radius={[0, 6, 6, 0]} barSize={18}>
                        {gradeStats.map((entry: any, index: number) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.rate >= 90 ? "#10b981" : entry.rate >= 75 ? "#2563eb" : "#f59e0b"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Lists Section */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-slate-200/80 shadow-sm bg-white rounded-xl overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 py-4">
                <div>
                  <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    Frequent Absences
                  </CardTitle>
                  <CardDescription>Students who may need parent follow-up</CardDescription>
                </div>
                <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700 font-semibold">
                  {interventionList.length} Students
                </Badge>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
                  {interventionList.map((item: any) => (
                    <div
                      key={item.studentId}
                      className="px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-red-50 border border-red-100 text-red-700 flex items-center justify-center font-bold text-sm">
                          {item.absentCount}
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-slate-900">{item.name}</p>
                          <p className="text-xs text-slate-500">{item.gradeName}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.phone && (
                          <Button variant="outline" size="icon" className="h-8 w-8" asChild>
                            <a href={`tel:${item.phone}`} title={`Call ${item.phone}`}>
                              <Phone className="h-3.5 w-3.5 text-slate-600" />
                            </a>
                          </Button>
                        )}
                        <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
                          <Link
                            href={
                              item.gradeId
                                ? `/students/${item.gradeId}/${item.studentId}`
                                : "/students/all"
                            }
                          >
                            View Profile
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                  {interventionList.length === 0 && (
                    <div className="text-center py-14 text-slate-400">
                      <CheckCircle2 className="h-10 w-10 mx-auto mb-2 opacity-30" />
                      <p className="text-sm font-medium text-slate-500">No frequent-absence alerts.</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/80 shadow-sm bg-white rounded-xl overflow-hidden">
              <CardHeader className="border-b border-slate-100 py-4">
                <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Users className="h-4 w-4 text-emerald-600" />
                  Grade Standings
                </CardTitle>
                <CardDescription>Grades ranked by attendance rate</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
                  {gradeStats.length === 0 ? (
                    <div className="text-center py-14 text-slate-400 text-sm">
                      No grade attendance records yet.
                    </div>
                  ) : (
                    [...gradeStats]
                      .sort((a: any, b: any) => b.rate - a.rate)
                      .map((grade: any, idx: number) => (
                        <div
                          key={grade.gradeId}
                          className="px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={cn(
                                "w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold",
                                idx === 0
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-slate-100 text-slate-500"
                              )}
                            >
                              {idx + 1}
                            </div>
                            <span className="font-medium text-sm text-slate-900">{grade.gradeName}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-bold text-slate-900">
                              {Math.round(grade.rate)}%
                            </span>
                            <div
                              className={cn(
                                "w-1.5 h-6 rounded-full",
                                grade.rate >= 90
                                  ? "bg-emerald-500"
                                  : grade.rate >= 75
                                  ? "bg-blue-500"
                                  : "bg-amber-500"
                              )}
                            />
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

function StatsCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  trendReversed,
  accent,
}: {
  title: string
  value: string | number
  description: string
  icon: React.ComponentType<{ className?: string }>
  trend?: "up" | "down"
  trendReversed?: boolean
  accent: "blue" | "slate" | "red" | "emerald"
}) {
  const accentMap = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    slate: "bg-slate-100 text-slate-700 border-slate-200",
    red: "bg-red-50 text-red-600 border-red-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
  }

  return (
    <Card className="border-slate-200/80 shadow-sm bg-white rounded-xl">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">{title}</span>
          <div className={cn("p-2 rounded-lg border", accentMap[accent])}>
            <Icon className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <div className="text-2xl font-bold tracking-tight text-slate-900">{value}</div>
          {trend && (
            <div
              className={cn(
                "flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-semibold",
                (trend === "up" && !trendReversed) || (trend === "down" && trendReversed)
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700"
              )}
            >
              {trend === "up" ? (
                <ArrowUpRight className="h-3 w-3" />
              ) : (
                <ArrowDownRight className="h-3 w-3" />
              )}
            </div>
          )}
        </div>
        <p className="text-xs text-slate-500 mt-1">{description}</p>
      </CardContent>
    </Card>
  )
}
