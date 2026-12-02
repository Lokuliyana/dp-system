"use client";

import { useState, useMemo, useEffect } from "react";
import { Search, X, Phone, ChevronRight, Users, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useGrades } from "@/hooks/useGrades";
import { useStudents } from "@/hooks/useStudents";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MobileStudentProfile } from "@/components/students/mobile-student-profile";
import type { Student } from "@/types/models";
import { cn } from "@/lib/utils";

/**
 * Mobile-first universal student search & grade filter directory.
 * Shows admission number, grade, parent contact, and one-tap emergency call.
 */
export function MobileStudentDirectory() {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedGradeId, setSelectedGradeId] = useState<string>("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Short debounce so server queries stay light while cached/client filtering stays instant
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 150);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const { data: grades = [] } = useGrades();
  const sortedGrades = useMemo(
    () => [...grades].sort((a, b) => a.level - b.level),
    [grades]
  );

  const { data: studentResponse, isFetching } = useStudents({
    search: debouncedSearch || undefined,
    gradeId: selectedGradeId || undefined,
    limit: 60,
  });

  const gradeNameMap = useMemo(() => {
    const map = new Map<string, string>();
    grades.forEach((g) => map.set(g.id, g.nameEn || g.nameSi));
    return map;
  }, [grades]);

  const getStudentGradeLabel = (student: Student) => {
    if (student.gradeId && typeof student.gradeId === "object") {
      return student.gradeId.nameEn || gradeNameMap.get(student.gradeId._id) || "Grade";
    }
    return gradeNameMap.get(student.gradeId as string) || "Grade";
  };

  // Instant client-side refinement on top of fetched items
  const students = useMemo(() => {
    const items = studentResponse?.items || [];
    const term = searchTerm.trim().toLowerCase();
    if (!term) return items;

    return items.filter((s) => {
      const fullName = `${s.fullNameEn || ""} ${s.nameWithInitialsSi || ""} ${s.firstNameEn || ""} ${s.lastNameEn || ""}`.toLowerCase();
      const admission = (s.admissionNumber || "").toLowerCase();
      const phones = `${s.motherNumber || ""} ${s.fatherNumber || ""} ${s.emergencyNumber || ""} ${s.phoneNum || ""}`.toLowerCase();
      return fullName.includes(term) || admission.includes(term) || phones.includes(term);
    });
  }, [studentResponse?.items, searchTerm]);

  if (selectedStudent) {
    return (
      <MobileStudentProfile
        student={selectedStudent}
        gradeLabel={getStudentGradeLabel(selectedStudent)}
        onBack={() => setSelectedStudent(null)}
      />
    );
  }

  return (
    <div className="flex flex-col min-h-full w-full max-w-full min-w-0 overflow-x-hidden bg-slate-50">
      {/* Sticky Search & Grade Filter Bar */}
      <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md px-3 pt-3 pb-2.5 space-y-2.5">
        <div className="relative flex items-center">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <Input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, admission #, or phone..."
            className="h-11 pl-10 pr-10 rounded-xl bg-slate-100 border-transparent focus:bg-white focus:border-primary text-base"
            autoFocus
          />
          {searchTerm ? (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-2.5 flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          ) : isFetching ? (
            <Loader2 className="h-4 w-4 animate-spin text-primary absolute right-3.5" />
          ) : null}
        </div>

        {/* Grade Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedGradeId("")}
            className={cn(
              "flex-shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
              selectedGradeId === ""
                ? "bg-primary text-white shadow-xs"
                : "bg-slate-100 text-slate-600"
            )}
          >
            All Grades
          </button>
          {sortedGrades.map((grade) => (
            <button
              key={grade.id}
              type="button"
              onClick={() =>
                setSelectedGradeId((prev) => (prev === grade.id ? "" : grade.id))
              }
              className={cn(
                "flex-shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                selectedGradeId === grade.id
                  ? "bg-primary text-white shadow-xs"
                  : "bg-slate-100 text-slate-600"
              )}
            >
              {grade.nameEn || grade.nameSi}
            </button>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        <span>
          {students.length} {students.length === 1 ? "Student" : "Students"}
          {studentResponse?.total && studentResponse.total > students.length
            ? ` of ${studentResponse.total}`
            : ""}
        </span>
        {isFetching && <span className="text-primary">Updating...</span>}
      </div>

      {/* Student Cards */}
      <div className="px-3 pb-6 space-y-2.5">
        {students.length === 0 && !isFetching ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white py-12 px-4 text-center">
            <Users className="h-8 w-8 text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-700">No students found</p>
            <p className="text-xs text-slate-400 mt-1">
              Try a different name, admission number, or grade filter.
            </p>
          </div>
        ) : (
          students.map((student) => {
            const id = student.id || (student as any)._id;
            const displayName =
              student.fullNameEn ||
              student.nameWithInitialsSi ||
              `${student.firstNameEn || ""} ${student.lastNameEn || ""}`.trim();
            const gradeLabel = getStudentGradeLabel(student);
            const parentName = student.motherNameEn || student.fatherNameEn;
            const quickPhone =
              student.emergencyNumber ||
              student.motherNumber ||
              student.fatherNumber ||
              student.phoneNum;

            return (
              <div
                key={id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedStudent(student)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setSelectedStudent(student);
                }}
                className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs active:scale-[0.99] transition-transform"
              >
                <Avatar className="h-11 w-11 flex-shrink-0 border border-slate-200">
                  <AvatarImage src={student.photoUrl} alt={displayName} />
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                    {(student.firstNameEn?.[0] || student.firstNameSi?.[0] || "S").toUpperCase()}
                    {(student.lastNameEn?.[0] || student.lastNameSi?.[0] || "").toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {displayName}
                    </p>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-mono font-semibold text-slate-700">
                      #{student.admissionNumber}
                    </span>
                    <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-semibold">
                      {gradeLabel}
                    </Badge>
                  </div>

                  {(parentName || quickPhone) && (
                    <p className="mt-1 text-xs text-slate-500 truncate">
                      {parentName ? `${parentName}` : "Parent"}
                      {quickPhone ? ` • ${quickPhone}` : ""}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {quickPhone && (
                    <a
                      href={`tel:${quickPhone.replace(/[^\d+]/g, "")}`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-100 active:scale-95 transition-transform"
                      aria-label={`Call ${displayName} emergency contact`}
                    >
                      <Phone className="h-4 w-4" />
                    </a>
                  )}
                  <ChevronRight className="h-4 w-4 text-slate-300" />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
