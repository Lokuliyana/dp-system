"use client";

import { useState, useMemo } from "react";
import { CalendarCheck, Search } from "lucide-react";
import { format, isSunday, addDays, nextSunday, setHours, setMinutes, isBefore, isAfter, startOfDay, startOfMonth, endOfMonth } from "date-fns";
import { LayoutController, DynamicPageHeader } from "@/components/layout/dynamic";
import { AttendanceMenu } from "@/components/attendance/attendance-menu";
import { 
  Button, 
  Card, 
  CardContent, 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue,
  Input,
  Alert,
  AlertDescription,
} from "@/components/ui";
import { DatePicker } from "@/components/ui/date-picker";
import { useGrades } from "@/hooks/useGrades";
import { useStudentsByGrade } from "@/hooks/useStudents";
import { useMarkAttendance, useUpdateAttendance, useDeleteAttendance, useAttendanceByDate } from "@/hooks/useAttendance";
import { attendanceService } from "@/services/masterdata/attendance.service";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@/lib/queryKeys";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { usePermission } from "@/hooks/usePermission";
import { useCurrentUser } from "@/hooks/useAuth";
import { PermissionGuard } from "@/components/auth/permission-guard";
import { AlertCircle, CheckCheck, Users as UsersLucide } from "lucide-react";

import { useSchoolConfig } from "@/hooks/useSchoolConfig";
import { calendarService, type OrganizationCalendarEntry } from "@/services/calendar.service";
import { useEffect, useCallback } from "react";
import { getDay, parseISO } from "date-fns";
import { useIsMobile } from "@/hooks/use-mobile";
import { MobileMarkAttendance } from "@/components/attendance/mobile-mark-attendance";

export default function MarkAttendancePage() {
  const isMobile = useIsMobile();
  const { can } = usePermission();
  const { data: currentUser } = useCurrentUser();
  const { data: grades = [] } = useGrades();
  const [selectedGradeId, setSelectedGradeId] = useState<string>("");
  const { config, isLoading: isLoadingConfig } = useSchoolConfig();
  const [calendarEntries, setCalendarEntries] = useState<OrganizationCalendarEntry[]>([]);
  
  // Logic to determine the default allowed day
  const getDefaultDate = useCallback((configData: any) => {
    const now = new Date();
    const allowedDay = configData?.allowedDayOfWeek ?? 0; // Default to Sunday
    
    // Check if today matches the allowed day
    if (getDay(now) === allowedDay) {
      const [h, m] = (configData?.endTime || "13:00").split(":").map(Number);
      const cutOff = setMinutes(setHours(startOfDay(now), h), m);
      if (isAfter(now, cutOff)) {
        // Find next allowed day
        return addDays(now, (allowedDay + 7 - getDay(now)) % 7 || 7);
      }
      return now;
    }
    // Default to next allowed day
    return addDays(now, (allowedDay + 7 - getDay(now)) % 7 || 7);
  }, []);

  const [date, setDate] = useState<Date>(new Date());
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  // Fetch calendar entries for the current month
  useEffect(() => {
    const start = format(startOfMonth(date), "yyyy-MM-dd");
    const end = format(endOfMonth(date), "yyyy-MM-dd");
    calendarService.getCalendarRange(start, end).then(setCalendarEntries);
  }, [date]);

  const formattedDate = date ? format(date, "yyyy-MM-dd") : "";

  const queryClient = useQueryClient();
  const { data: students = [], isLoading: isLoadingStudents } = useStudentsByGrade(selectedGradeId);
  const { data: existingAttendance = [], isLoading: isLoadingAttendance } = useAttendanceByDate(formattedDate, selectedGradeId);
  const markAttendanceMutation = useMarkAttendance(formattedDate, selectedGradeId);
  const updateAttendanceMutation = useUpdateAttendance(formattedDate, selectedGradeId);
  const deleteAttendanceMutation = useDeleteAttendance(formattedDate, selectedGradeId);
  const [isBulkMarking, setIsBulkMarking] = useState(false);

  // Sunday / time-window lock temporarily removed
  const markingStatus = useMemo(() => {
    if (!date) return { canMark: false, reason: "Please select a date" };
    if (currentUser && !can("student.attendance.create")) {
      return { canMark: false, reason: "You do not have permission to mark attendance" };
    }
    return { canMark: true, reason: "" };
  }, [date, currentUser, can]);

  // Local state to track attendance changes before saving (null = explicitly deselected)
  const [attendanceState, setAttendanceState] = useState<Record<string, "present" | "absent" | null>>({});

  // Reset optimistic state when switching grade or date
  useEffect(() => {
    setAttendanceState({});
  }, [selectedGradeId, formattedDate]);

  const sortedGrades = useMemo(
    () => [...grades].sort((a, b) => (a.level ?? 0) - (b.level ?? 0)),
    [grades]
  );

  const filteredStudents = useMemo(() => {
    if (!searchQuery) return students;
    const lowerQuery = searchQuery.toLowerCase();
    return students.filter(s => 
      s.firstNameEn?.toLowerCase().includes(lowerQuery) || 
      s.lastNameEn?.toLowerCase().includes(lowerQuery) ||
      s.admissionNumber.toLowerCase().includes(lowerQuery) ||
      s.nameWithInitialsSi?.toLowerCase().includes(lowerQuery)
    );
  }, [students, searchQuery]);

  const revertOptimistic = (studentId: string) => {
    setAttendanceState(prev => {
      const newState = { ...prev };
      delete newState[studentId];
      return newState;
    });
  };

  const handleMark = (studentId: string, status: "present" | "absent") => {
    const currentStatus = getStatus(studentId);
    const existingRecord = existingAttendance.find(a => a.studentId === studentId);
    const recordId = existingRecord ? (existingRecord.id || (existingRecord as any)._id) : undefined;

    // Tapping the already-active status deselects it
    if (currentStatus === status) {
      setAttendanceState(prev => ({ ...prev, [studentId]: null }));
      if (recordId) {
        deleteAttendanceMutation.mutate(recordId, {
          onError: (err) => {
            toast({ title: "Failed to clear attendance", description: String(err), variant: "destructive" });
            revertOptimistic(studentId);
          },
        });
      }
      return;
    }

    setAttendanceState(prev => ({ ...prev, [studentId]: status }));

    if (recordId) {
      updateAttendanceMutation.mutate(
        { id: recordId, status },
        {
          onError: (err) => {
            toast({ title: "Failed to update attendance", description: String(err), variant: "destructive" });
            revertOptimistic(studentId);
          },
        }
      );
    } else {
      markAttendanceMutation.mutate({
        date: formattedDate,
        studentId,
        gradeId: selectedGradeId,
        status
      }, {
        onError: (err) => {
          toast({ title: "Failed to mark attendance", description: String(err), variant: "destructive" });
          revertOptimistic(studentId);
        }
      });
    }
  };

  const handleMarkAllPresent = async () => {
    if (!selectedGradeId || !markingStatus.canMark || filteredStudents.length === 0) return;

    const toMark = filteredStudents.filter(s => getStatus(s.id) !== "present");
    if (toMark.length === 0) {
      toast({ title: "All students are already marked present" });
      return;
    }

    setIsBulkMarking(true);
    setAttendanceState(prev => {
      const next = { ...prev };
      toMark.forEach(s => { next[s.id] = "present"; });
      return next;
    });

    try {
      await Promise.all(
        toMark.map(s => {
          const existingRecord = existingAttendance.find(a => a.studentId === s.id);
          const recordId = existingRecord?.id || (existingRecord as any)?._id;
          if (recordId) {
            return attendanceService.update(recordId, "present");
          }
          return attendanceService.mark({
            date: formattedDate,
            studentId: s.id,
            gradeId: selectedGradeId,
            status: "present",
          });
        })
      );
      await queryClient.invalidateQueries({ queryKey: qk.attendance.byDate(formattedDate, selectedGradeId) });
      toast({ title: "Marked all present", description: `Updated ${toMark.length} students.` });
    } catch (err) {
      toast({ title: "Some attendance records failed to save", description: String(err), variant: "destructive" });
      setAttendanceState({});
    } finally {
      setIsBulkMarking(false);
    }
  };

  const getStatus = (studentId: string) => {
    if (studentId in attendanceState) {
      return attendanceState[studentId] ?? undefined;
    }
    const remote = existingAttendance.find(a => a.studentId === studentId);
    return remote?.status;
  };

  const isDateDisabled = (_d: Date) => false;

  const selectedGrade = grades.find(g => g.id === selectedGradeId);

  if (isMobile) {
    return (
      <MobileMarkAttendance
        grades={sortedGrades}
        selectedGradeId={selectedGradeId}
        onSelectGrade={setSelectedGradeId}
        date={date}
        onDateChange={setDate}
        isDateDisabled={isDateDisabled}
        markingStatus={markingStatus}
        students={filteredStudents}
        isLoadingStudents={isLoadingStudents}
        isLoadingAttendance={isLoadingAttendance}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        getStatus={getStatus}
        onMark={handleMark}
        onMarkAllPresent={handleMarkAllPresent}
        isBulkMarking={isBulkMarking}
      />
    );
  }

  return (
    <PermissionGuard permission="student.attendance.read">
      <LayoutController showMainMenu showHorizontalToolbar>
        <AttendanceMenu />

      <DynamicPageHeader
        title="Mark Attendance"
        subtitle="Record daily attendance for students."
        icon={CalendarCheck}
        actions={
          selectedGradeId
            ? [
                {
                  type: "button",
                  props: {
                    variant: "outline",
                    children: "Change Grade",
                    onClick: () => setSelectedGradeId(""),
                  },
                },
              ]
            : []
        }
      />

      <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
        {/* Prominent Inline Controls Bar (no hunting in the top bar) */}
        <Card className="border-slate-200/80 shadow-sm">
          <CardContent className="p-4 flex flex-col md:flex-row md:items-end gap-4">
            <div className="flex-1 min-w-[200px] space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Grade</label>
              <Select value={selectedGradeId} onValueChange={setSelectedGradeId}>
                <SelectTrigger className="h-10 bg-white">
                  <SelectValue placeholder="Choose a grade..." />
                </SelectTrigger>
                <SelectContent>
                  {sortedGrades.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.nameSi ? `${g.nameSi} (${g.nameEn})` : g.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-full md:w-56 space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Date</label>
              <DatePicker
                date={date}
                setDate={(d) => d && setDate(d)}
                disabled={isDateDisabled}
              />
            </div>

            {selectedGradeId && (
              <div className="flex-1 min-w-[200px] space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Search Student</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Name or admission no..."
                    className="pl-9 h-10 bg-white"
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Show clear reason when marking window is closed */}
        {!markingStatus.canMark && markingStatus.reason && (
          <Alert className="border-amber-200 bg-amber-50 text-amber-900">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="font-medium">
              {markingStatus.reason}. You can still view existing attendance records below.
            </AlertDescription>
          </Alert>
        )}

        {/* Grade Picker Grid when no grade is selected (never a blank page!) */}
        {!selectedGradeId ? (
          <div className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-slate-800">Select a Grade to Mark Attendance</h2>
              <p className="text-sm text-slate-500">Click any grade below to open the student list for {format(date, "PPP")}.</p>
            </div>
            {sortedGrades.length === 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-24 animate-pulse bg-slate-100 rounded-xl" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {sortedGrades.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGradeId(g.id)}
                    className="text-left p-4 rounded-xl border border-slate-200 bg-white hover:border-primary hover:shadow-md transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 group-hover:text-primary transition-colors">
                        {g.nameSi || g.nameEn}
                      </span>
                      <UsersLucide className="h-4 w-4 text-slate-400 group-hover:text-primary" />
                    </div>
                    {g.nameSi && (
                      <p className="text-xs text-slate-500 mt-1">{g.nameEn}</p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-slate-800">
                {selectedGrade?.nameSi || selectedGrade?.nameEn} Students{" "}
                <span className="text-muted-foreground text-sm font-normal">({filteredStudents.length})</span>
              </h2>
              {filteredStudents.length > 0 && (
                <Button
                  size="sm"
                  onClick={handleMarkAllPresent}
                  disabled={!markingStatus.canMark || isBulkMarking || isLoadingStudents}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                >
                  <CheckCheck className="h-4 w-4" />
                  {isBulkMarking ? "Marking All..." : "Mark All Present"}
                </Button>
              )}
            </div>

            {isLoadingStudents || isLoadingAttendance ? (
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="h-16 animate-pulse bg-slate-100 rounded-md" />
                ))}
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-lg border border-dashed">
                <UsersIcon className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <p className="text-muted-foreground">No students found.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredStudents.map(student => {
                  const status = getStatus(student.id);
                  const isMarked = !!status;

                  return (
                    <div 
                      key={student.id} 
                      className={cn(
                        "flex items-center justify-between p-3 rounded-lg border bg-white transition-colors",
                        status === "present" && "border-green-200 bg-green-50/50",
                        status === "absent" && "border-red-200 bg-red-50/50"
                      )}
                    >
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-900 text-base">
                          {student.nameWithInitialsSi}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {student.admissionNumber}
                        </span>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant={status === "present" ? "default" : "outline"}
                          disabled={!markingStatus.canMark || markAttendanceMutation.isPending || updateAttendanceMutation.isPending || isBulkMarking}
                          className={cn(
                            "w-24 h-10 font-medium transition-all",
                            status === "present" 
                              ? "bg-green-600 hover:bg-green-700 text-white shadow-sm" 
                              : "hover:bg-green-50 hover:text-green-700 hover:border-green-200 text-slate-600",
                            !markingStatus.canMark && "opacity-50 cursor-not-allowed"
                          )}
                          onClick={() => handleMark(student.id, "present")}
                        >
                          Present
                        </Button>
                        <Button
                          size="sm"
                          variant={status === "absent" ? "default" : "outline"}
                          disabled={!markingStatus.canMark || markAttendanceMutation.isPending || updateAttendanceMutation.isPending || isBulkMarking}
                          className={cn(
                            "w-24 h-10 font-medium transition-all",
                            status === "absent" 
                              ? "bg-red-600 hover:bg-red-700 text-white shadow-sm" 
                              : "hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-slate-600",
                            !markingStatus.canMark && "opacity-50 cursor-not-allowed"
                          )}
                          onClick={() => handleMark(student.id, "absent")}
                        >
                          Absent
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
      </LayoutController>
    </PermissionGuard>
  );
}

function UsersIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}
