"use client";

import { useState, useMemo } from "react";
import {
  ChevronLeft,
  Phone,
  ShieldAlert,
  User,
  CalendarCheck,
  GraduationCap,
  Award,
  Loader2,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useStudent360 } from "@/hooks/useStudents";
import type { Student, Student360 } from "@/types/models";
import { cn } from "@/lib/utils";

interface MobileStudentProfileProps {
  student: Student;
  gradeLabel?: string;
  onBack: () => void;
}

type ProfileSection = "overview" | "attendance" | "exams" | "activities";

function sanitizePhone(phone?: string) {
  if (!phone) return "";
  return phone.replace(/[^\d+]/g, "");
}

export function MobileStudentProfile({
  student,
  gradeLabel,
  onBack,
}: MobileStudentProfileProps) {
  const [activeSection, setActiveSection] = useState<ProfileSection>("overview");
  const studentId = student.id || (student as any)._id;
  const { data: rawViewData, isLoading } = useStudent360(studentId);
  const viewData = rawViewData as Student360 | undefined;

  const s: Student = viewData?.student || student;
  const displayName = s.fullNameEn || s.nameWithInitialsSi || `${s.firstNameEn || ""} ${s.lastNameEn || ""}`.trim();
  const resolvedGrade =
    gradeLabel ||
    (typeof s.gradeId === "object" && s.gradeId !== null ? s.gradeId.nameEn : undefined) ||
    "Grade";

  const contacts = useMemo(() => {
    const list: Array<{
      label: string;
      name?: string;
      number: string;
      isEmergency?: boolean;
    }> = [];

    if (s.emergencyNumber) {
      list.push({
        label: "Emergency",
        number: s.emergencyNumber,
        isEmergency: true,
      });
    }
    if (s.motherNumber || s.motherNameEn) {
      if (s.motherNumber) {
        list.push({
          label: "Mother",
          name: s.motherNameEn,
          number: s.motherNumber,
        });
      }
    }
    if (s.fatherNumber || s.fatherNameEn) {
      if (s.fatherNumber) {
        list.push({
          label: "Father",
          name: s.fatherNameEn,
          number: s.fatherNumber,
        });
      }
    }
    if (s.phoneNum && s.phoneNum !== s.motherNumber && s.phoneNum !== s.fatherNumber && s.phoneNum !== s.emergencyNumber) {
      list.push({
        label: "Student / Home",
        number: s.phoneNum,
      });
    }
    (s.emergencyContacts || []).forEach((ec) => {
      if (ec.number) {
        list.push({
          label: ec.relationshipEn || ec.relationshipSi || "Emergency",
          name: ec.nameEn || ec.nameSi,
          number: ec.number,
          isEmergency: true,
        });
      }
    });
    (viewData?.parents || []).forEach((p) => {
      if (p.phoneNum && !list.some((item) => item.number === p.phoneNum)) {
        list.push({
          label: (p as any).relationshipEn || (p as any).relationshipSi || "Parent",
          name: p.fullNameEn || p.fullNameSi,
          number: p.phoneNum,
        });
      }
    });

    return list;
  }, [s, viewData?.parents]);

  const attendanceSummary = useMemo(() => {
    const records = viewData?.attendance || [];
    const present = records.filter((r) => r.status === "present").length;
    const absent = records.filter((r) => r.status === "absent").length;
    const total = records.length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent, total, rate, records: records.slice(0, 15) };
  }, [viewData?.attendance]);

  const sectionTabs: Array<{ id: ProfileSection; label: string; icon: typeof User }> = [
    { id: "overview", label: "Overview", icon: User },
    { id: "attendance", label: "Attendance", icon: CalendarCheck },
    { id: "exams", label: "Exams", icon: GraduationCap },
    { id: "activities", label: "Portfolio", icon: Award },
  ];

  return (
    <div className="flex flex-col min-h-full w-full max-w-full min-w-0 overflow-x-hidden bg-slate-50 pb-6">
      {/* Sticky Student Header */}
      <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md px-3 py-3">
        <div className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 active:scale-95 transition-transform"
            aria-label="Back to search"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <Avatar className="h-11 w-11 flex-shrink-0 border border-slate-200">
            <AvatarImage src={s.photoUrl} alt={displayName} />
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
              {(s.firstNameEn?.[0] || s.firstNameSi?.[0] || "S").toUpperCase()}
              {(s.lastNameEn?.[0] || s.lastNameSi?.[0] || "").toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <h1 className="text-base font-bold text-slate-900 truncate leading-tight">
              {displayName}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-700">#{s.admissionNumber}</span>
              <span>•</span>
              <span>{resolvedGrade}</span>
              <Badge
                variant={s.status === "inactive" ? "destructive" : "secondary"}
                className="h-5 px-1.5 text-[10px] capitalize"
              >
                {s.status || "active"}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="p-3 space-y-3">
        {/* Emergency & Parent Contacts Card - Always Prominent */}
        <div className="rounded-2xl border border-rose-200/80 bg-white p-3.5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600">
              <ShieldAlert className="h-4 w-4" />
              <span>Emergency &amp; Parent Contacts</span>
            </div>
            {s.whatsappNumber && (
              <a
                href={`https://wa.me/${sanitizePhone(s.whatsappNumber).replace(/^\+/, "")}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 active:scale-95"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            )}
          </div>

          {contacts.length > 0 ? (
            <div className="space-y-2">
              {contacts.map((c, idx) => (
                <div
                  key={`${c.label}-${c.number}-${idx}`}
                  className={cn(
                    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl px-3 py-2.5",
                    c.isEmergency ? "bg-rose-50/80 border border-rose-100" : "bg-slate-50"
                  )}
                >
                  <div className="min-w-0 overflow-hidden">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                      {c.label}
                    </p>
                    {c.name && (
                      <p className="text-sm font-semibold text-slate-900 truncate">{c.name}</p>
                    )}
                    <p className="text-xs font-mono text-slate-600">{c.number}</p>
                  </div>
                  <a
                    href={`tel:${sanitizePhone(c.number)}`}
                    className={cn(
                      "inline-flex h-10 flex-shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white shadow-xs active:scale-95 transition-transform",
                      c.isEmergency ? "bg-rose-600" : "bg-primary"
                    )}
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Call
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-1">No phone numbers recorded for this student.</p>
          )}
        </div>

        {/* Section Pill Tabs */}
        <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-slate-200/70 p-1">
          {sectionTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 rounded-lg py-2 px-1 text-[11px] font-semibold transition-all",
                  active ? "bg-white text-primary shadow-xs" : "text-slate-600"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Loading indicator for 360 data */}
        {isLoading && (
          <div className="flex items-center justify-center gap-2 rounded-2xl bg-white p-6 text-xs font-medium text-slate-500 border border-slate-200">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Loading full student record...</span>
          </div>
        )}

        {/* Section Content */}
        {activeSection === "overview" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Student Information
            </h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[11px] text-slate-400">Sinhala Name</p>
                <p className="font-semibold text-slate-900">{s.nameWithInitialsSi || s.fullNameSi || "—"}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Gender</p>
                <p className="font-semibold text-slate-900 capitalize">{s.sex || "—"}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Date of Birth</p>
                <p className="font-semibold text-slate-900">
                  {s.dob ? format(new Date(s.dob), "yyyy-MM-dd") : "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Medium</p>
                <p className="font-semibold text-slate-900 capitalize">{s.medium || "—"}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Mother</p>
                <p className="font-semibold text-slate-900">{s.motherNameEn || "—"}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Father</p>
                <p className="font-semibold text-slate-900">{s.fatherNameEn || "—"}</p>
              </div>
            </div>
            {(s.addressEn || s.addressSi) && (
              <div className="pt-2 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-600">
                <MapPin className="h-4 w-4 flex-shrink-0 text-slate-400 mt-0.5" />
                <span>{s.addressEn || s.addressSi}</span>
              </div>
            )}
          </div>
        )}

        {activeSection === "attendance" && !isLoading && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-white border border-slate-200 p-2.5 text-center">
                <p className="text-lg font-bold text-primary">{attendanceSummary.rate}%</p>
                <p className="text-[10px] font-semibold text-slate-400 uppercase">Rate</p>
              </div>
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-2.5 text-center">
                <p className="text-lg font-bold text-emerald-700">{attendanceSummary.present}</p>
                <p className="text-[10px] font-semibold text-emerald-600 uppercase">Present</p>
              </div>
              <div className="rounded-xl bg-rose-50 border border-rose-100 p-2.5 text-center">
                <p className="text-lg font-bold text-rose-700">{attendanceSummary.absent}</p>
                <p className="text-[10px] font-semibold text-rose-600 uppercase">Absent</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
              {attendanceSummary.records.length > 0 ? (
                attendanceSummary.records.map((rec) => (
                  <div key={rec.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-slate-700">
                      {rec.date ? format(new Date(rec.date), "EEE, MMM d, yyyy") : "—"}
                    </span>
                    <Badge
                      variant={
                        rec.status === "present"
                          ? "default"
                          : rec.status === "absent"
                            ? "destructive"
                            : "secondary"
                      }
                      className="capitalize text-[10px]"
                    >
                      {rec.status}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="p-4 text-center text-xs text-slate-500">No attendance records yet.</p>
              )}
            </div>
          </div>
        )}

        {activeSection === "exams" && !isLoading && (
          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
            {(viewData?.examMarks || []).length > 0 ? (
              viewData!.examMarks.map((mark: any, idx: number) => (
                <div key={mark.id || idx} className="flex items-center justify-between px-3.5 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {mark.examName || `Term ${mark.term || ""}`}
                    </p>
                    <p className="text-xs text-slate-500">Year {mark.year ?? "—"}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary">{mark.mark ?? (mark.isPresent ? "—" : "Absent")}</p>
                    {mark.grade && (
                      <p className="text-[11px] font-semibold text-slate-400">{mark.grade}</p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="p-4 text-center text-xs text-slate-500">No exam marks recorded.</p>
            )}
          </div>
        )}

        {activeSection === "activities" && !isLoading && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Clubs &amp; Talents
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(viewData?.clubs || []).map((club) => (
                  <Badge key={club.id} variant="secondary" className="text-xs">
                    {club.nameEn}
                  </Badge>
                ))}
                {(viewData?.talents || []).map((talent) => (
                  <Badge key={talent.id} variant="outline" className="text-xs">
                    {talent.areaEn} ({talent.starLevel}★)
                  </Badge>
                ))}
                {(viewData?.clubs || []).length === 0 && (viewData?.talents || []).length === 0 && (
                  <p className="text-xs text-slate-500">No clubs or talents recorded.</p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Notes</h3>
              {(s.notes || []).length > 0 ? (
                <div className="space-y-2">
                  {s.notes.map((note, idx) => (
                    <div key={idx} className="rounded-xl bg-slate-50 p-2.5 text-xs">
                      <span className="font-bold uppercase text-[10px] text-primary">
                        {note.category}
                      </span>
                      <p className="mt-0.5 text-slate-700">{note.content}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No notes added.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
