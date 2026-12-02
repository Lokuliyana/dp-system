"use client";

import { format } from "date-fns";
import {
  AlertCircle,
  Calendar as CalendarIcon,
  CheckCheck,
  ChevronLeft,
  Loader2,
  Search,
  Users,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import type { Grade, Student } from "@/types/models";
import { cn } from "@/lib/utils";

interface MobileMarkAttendanceProps {
  grades: Grade[];
  selectedGradeId: string;
  onSelectGrade: (gradeId: string) => void;
  date: Date;
  onDateChange: (date: Date) => void;
  isDateDisabled: (date: Date) => boolean;
  markingStatus: { canMark: boolean; reason: string };
  students: Student[];
  isLoadingStudents: boolean;
  isLoadingAttendance: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  getStatus: (studentId: string) => "present" | "absent" | undefined;
  onMark: (studentId: string, status: "present" | "absent") => void;
  onMarkAllPresent: () => void;
  isBulkMarking: boolean;
}

export function MobileMarkAttendance({
  grades,
  selectedGradeId,
  onSelectGrade,
  date,
  onDateChange,
  isDateDisabled,
  markingStatus,
  students,
  isLoadingStudents,
  isLoadingAttendance,
  searchQuery,
  onSearchChange,
  getStatus,
  onMark,
  onMarkAllPresent,
  isBulkMarking,
}: MobileMarkAttendanceProps) {
  const selectedGrade = grades.find((g) => g.id === selectedGradeId);

  const counts = students.reduce(
    (acc, s) => {
      const st = getStatus(s.id);
      if (st === "present") acc.present += 1;
      else if (st === "absent") acc.absent += 1;
      return acc;
    },
    { present: 0, absent: 0 }
  );

  // Step 1: Grade Selection Grid
  if (!selectedGradeId) {
    return (
      <div className="flex flex-col min-h-full w-full max-w-full min-w-0 overflow-x-hidden bg-slate-50 p-3 space-y-4">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Attendance Date
            </p>
            <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5 mt-0.5 truncate">
              <CalendarIcon className="h-4 w-4 flex-shrink-0 text-primary" />
              <span className="truncate">{format(date, "EEE, MMM d, yyyy")}</span>
            </p>
          </div>
          <div className="w-[140px] flex-shrink-0 overflow-hidden [&>button]:w-full [&>button]:truncate [&>button]:px-2.5 [&>button]:text-xs">
            <DatePicker
              date={date}
              setDate={(d) => d && onDateChange(d)}
              disabled={isDateDisabled}
            />
          </div>
        </div>

        {!markingStatus.canMark && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-amber-600" />
            <span>{markingStatus.reason}</span>
          </div>
        )}

        <div>
          <h2 className="px-1 mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            Select a Grade
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            {grades.map((grade) => (
              <button
                key={grade.id}
                type="button"
                onClick={() => onSelectGrade(grade.id)}
                className="flex flex-col items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-2xs active:scale-[0.98] transition-transform"
              >
                <span className="text-base font-bold text-slate-900 leading-tight">
                  {grade.nameEn || grade.nameSi}
                </span>
                {grade.nameSi && grade.nameEn && (
                  <span className="mt-1 text-xs text-slate-500 truncate w-full">
                    {grade.nameSi}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Student Marking List for Selected Grade
  return (
    <div className="flex flex-col min-h-full w-full max-w-full min-w-0 overflow-x-hidden bg-slate-50">
      {/* Sticky Grade + Action Bar */}
      <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md px-3 pt-2.5 pb-2.5 space-y-2.5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => onSelectGrade("")}
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 active:scale-95 transition-transform"
              aria-label="Change grade"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="text-sm font-bold text-slate-900 truncate">
                {selectedGrade?.nameEn || selectedGrade?.nameSi || "Grade"}
              </h1>
              <p className="text-[11px] text-slate-500 truncate">
                {format(date, "EEE, MMM d")} • {students.length} students
              </p>
            </div>
          </div>

          {markingStatus.canMark && (
            <Button
              size="sm"
              onClick={onMarkAllPresent}
              disabled={isBulkMarking || isLoadingStudents || students.length === 0}
              className="h-9 rounded-xl px-2.5 text-xs font-bold gap-1 flex-shrink-0 whitespace-nowrap"
            >
              {isBulkMarking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCheck className="h-3.5 w-3.5" />
              )}
              <span>All Present</span>
            </Button>
          )}
        </div>

        {/* Search inside grade */}
        <div className="relative flex items-center">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 pointer-events-none" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter student by name or number..."
            className="h-10 pl-9 pr-9 rounded-xl bg-slate-100 border-transparent focus:bg-white focus:border-primary text-base"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 flex h-6 w-6 items-center justify-center rounded-full text-slate-400"
              aria-label="Clear filter"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Live Summary Strip */}
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-lg bg-emerald-50 py-1 text-[11px] font-bold text-emerald-700">
            Present: {counts.present}
          </div>
          <div className="rounded-lg bg-rose-50 py-1 text-[11px] font-bold text-rose-700">
            Absent: {counts.absent}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-3 space-y-2.5 pb-6">
        {!markingStatus.canMark && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-amber-600" />
            <span>{markingStatus.reason}</span>
          </div>
        )}

        {isLoadingStudents || isLoadingAttendance ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-white border border-slate-200 p-8 text-xs font-medium text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Loading students...</span>
          </div>
        ) : students.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white py-10 px-4 text-center">
            <Users className="h-8 w-8 text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-700">No students found</p>
          </div>
        ) : (
          students.map((student) => {
            const status = getStatus(student.id);
            const displayName =
              student.fullNameEn ||
              student.nameWithInitialsSi ||
              `${student.firstNameEn || ""} ${student.lastNameEn || ""}`.trim();

            return (
              <div
                key={student.id}
                className={cn(
                  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl border bg-white p-3 shadow-2xs transition-colors",
                  status === "present"
                    ? "border-emerald-200 bg-emerald-50/20"
                    : status === "absent"
                      ? "border-rose-200 bg-rose-50/20"
                      : "border-slate-200"
                )}
              >
                <div className="min-w-0 overflow-hidden">
                  <p className="text-sm font-bold text-slate-900 truncate leading-tight">
                    {displayName}
                  </p>
                  <p className="mt-0.5 text-xs font-mono text-slate-500 truncate">
                    #{student.admissionNumber}
                  </p>
                </div>

                {/* 1-Tap Status Buttons - always fixed width, never shrink */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    disabled={!markingStatus.canMark}
                    onClick={() => onMark(student.id, "present")}
                    className={cn(
                      "flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl text-sm font-bold transition-all active:scale-95 disabled:opacity-40",
                      status === "present"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600"
                    )}
                    aria-label={`Mark ${displayName} present`}
                  >
                    P
                  </button>
                  <button
                    type="button"
                    disabled={!markingStatus.canMark}
                    onClick={() => onMark(student.id, "absent")}
                    className={cn(
                      "flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl text-sm font-bold transition-all active:scale-95 disabled:opacity-40",
                      status === "absent"
                        ? "bg-rose-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600"
                    )}
                    aria-label={`Mark ${displayName} absent`}
                  >
                    A
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
