"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { FileText, Search, Save, AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { LayoutController, DynamicPageHeader } from "@/components/layout/dynamic";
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
  Badge,
} from "@/components/ui";
import { useGrades } from "@/hooks/useGrades";
import { useStudentsByGrade } from "@/hooks/useStudents";
import { useExamsList, useExamMarks, useUpdateExamMarks } from "@/hooks/useExams";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { ExamsMenu } from "@/components/exams/exams-menu";
import Link from "next/link";

function MarkExamContent() {
  const searchParams = useSearchParams();
  const initialExamId = searchParams.get("examId") || "";
  
  const [selectedExamId, setSelectedExamId] = useState<string>(initialExamId);
  const [selectedGradeId, setSelectedGradeId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    if (initialExamId) {
      setSelectedExamId(initialExamId);
    }
  }, [initialExamId]);

  const examId = selectedExamId;
  const { data: exams = [], isLoading: isLoadingExams } = useExamsList();
  const selectedExam = exams.find((e: any) => (e.id || e._id) === examId);
  const { data: grades = [] } = useGrades();

  // Filter grades to only those associated with this exam
  const examGrades = useMemo(() => {
    if (!selectedExam) return [];
    const ids = selectedExam.gradeIds.map((g: any) => (typeof g === 'string' ? g : (g.id || g._id)));
    return grades
      .filter(g => ids.includes(g.id))
      .sort((a, b) => (a.level ?? 0) - (b.level ?? 0));
  }, [selectedExam, grades]);

  // Reset grade and local marks when exam changes
  useEffect(() => {
    setSelectedGradeId("");
    setLocalMarks({});
  }, [examId]);

  // Set default grade if only one exists
  useEffect(() => {
    if (examGrades.length === 1 && !selectedGradeId) {
      setSelectedGradeId(examGrades[0].id);
    }
  }, [examGrades, selectedGradeId]);

  const { data: studentMarks = [], isLoading: isLoadingMarks } = useExamMarks(examId, selectedGradeId);
  const updateMarksMutation = useUpdateExamMarks(examId, selectedGradeId);

  // Local state for buffered marks entry
  const [localMarks, setLocalMarks] = useState<Record<string, { mark: string; comment: string; isPresent: boolean }>>({});

  // Sync local marks with remote data when selectedGradeId or studentMarks change
  useEffect(() => {
    if (studentMarks.length > 0) {
      const initial: Record<string, any> = {};
      studentMarks.forEach((m: any) => {
      const studentId = m.student.id || m.student._id;
      initial[studentId] = {
        mark: m.mark.toString(),
        isPresent: m.isPresent !== false,
        comment: m.comment || "",
      };
      });
      setLocalMarks(initial);
    }
  }, [studentMarks, selectedGradeId]);

  const filteredStudents = useMemo(() => {
    if (!studentMarks) return [];
    if (!searchQuery) return studentMarks;
    const lowerQuery = searchQuery.toLowerCase();
    return studentMarks.filter((m: any) => 
      m.student.firstNameEn?.toLowerCase().includes(lowerQuery) || 
      m.student.lastNameEn?.toLowerCase().includes(lowerQuery) ||
      m.student.admissionNumber.toLowerCase().includes(lowerQuery)
    );
  }, [studentMarks, searchQuery]);

  const handleMarkChange = (studentId: string, mark: string) => {
    setLocalMarks(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], mark }
    }));
  };

  const handlePresenceToggle = (studentId: string) => {
    setLocalMarks(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], isPresent: !prev[studentId]?.isPresent }
    }));
  };

  const handleSave = () => {
    if (!selectedGradeId) return;

    const marksToUpdate = Object.entries(localMarks).map(([studentId, data]) => ({
      studentId,
      gradeId: selectedGradeId,
      mark: data.isPresent ? parseFloat(data.mark) || 0 : 0,
      isPresent: data.isPresent,
      comment: data.comment,
    }));

    updateMarksMutation.mutate({ marks: marksToUpdate }, {
      onSuccess: () => {
        toast({ title: "Success", description: "Exam marks saved successfully." });
      },
      onError: (err) => {
        toast({ title: "Error", description: String(err), variant: "destructive" });
      }
    });
  };

  return (
    <LayoutController showMainMenu showHorizontalToolbar>
      <ExamsMenu />
      <DynamicPageHeader
        title={selectedExam ? `${selectedExam.nameSi || selectedExam.nameEn}` : "Enter Exam Marks"}
        subtitle={selectedExam ? `Recording results for ${selectedExam.nameEn}` : "Select an exam paper and grade"}
        icon={FileText}
        actions={
          selectedGradeId
            ? [
                {
                  type: "button",
                  props: {
                    variant: "default",
                    icon: Save,
                    children: updateMarksMutation.isPending ? "Saving..." : "Save All Marks",
                    onClick: handleSave,
                    disabled: updateMarksMutation.isPending,
                  },
                },
              ]
            : []
        }
      />

      <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-4">
          <Button asChild variant="ghost" size="sm" className="text-slate-500">
            <Link href="/exams">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Exams
            </Link>
          </Button>
        </div>

        {/* Prominent Inline Controls Bar */}
        <Card className="border-slate-200/80 shadow-sm">
          <CardContent className="p-4 flex flex-col md:flex-row md:items-end gap-4">
            <div className="flex-1 min-w-[220px] space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Exam Paper</label>
              <Select value={selectedExamId} onValueChange={setSelectedExamId}>
                <SelectTrigger className="h-10 bg-white">
                  <SelectValue placeholder={isLoadingExams ? "Loading exams..." : "Choose an exam paper..."} />
                </SelectTrigger>
                <SelectContent>
                  {exams.map((e: any) => {
                    const id = e.id || e._id;
                    return (
                      <SelectItem key={id} value={id}>
                        {e.nameSi ? `${e.nameSi} (${e.nameEn})` : e.nameEn}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            {selectedExam && (
              <div className="flex-1 min-w-[180px] space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Grade</label>
                <Select value={selectedGradeId} onValueChange={setSelectedGradeId}>
                  <SelectTrigger className="h-10 bg-white">
                    <SelectValue placeholder="Choose a grade..." />
                  </SelectTrigger>
                  <SelectContent>
                    {examGrades.map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.nameSi ? `${g.nameSi} (${g.nameEn})` : g.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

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

        {/* Step A: No Exam selected -> show clickable Exam Cards */}
        {!selectedExam ? (
          isLoadingExams ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 animate-pulse bg-slate-100 rounded-xl" />
              ))}
            </div>
          ) : exams.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <FileText className="h-10 w-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-800">No Exam Papers Found</h3>
              <p className="text-sm text-slate-500 mt-1">Create an exam paper first before entering marks.</p>
              <Button asChild className="mt-4" variant="outline">
                <Link href="/exams">Go to Exams</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <h2 className="text-base font-semibold text-slate-800">Select an Exam Paper</h2>
                <p className="text-sm text-slate-500">Click an exam paper below to start entering student marks.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {exams.map((exam: any) => {
                  const id = exam.id || exam._id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedExamId(id)}
                      className="text-left p-4 rounded-xl border border-slate-200 bg-white hover:border-primary hover:shadow-md transition-all group"
                    >
                      <Badge variant="outline" className="text-[10px] uppercase mb-2">
                        {exam.type}
                      </Badge>
                      <h3 className="font-bold text-slate-900 group-hover:text-primary transition-colors">
                        {exam.nameSi || exam.nameEn}
                      </h3>
                      {exam.nameSi && (
                        <p className="text-xs text-slate-500 mt-0.5">{exam.nameEn}</p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )
        ) : !selectedGradeId ? (
          /* Step B: Exam selected, no Grade selected -> show clickable Grade Cards */
          <div className="space-y-3">
            <div>
              <h2 className="text-base font-semibold text-slate-800">Select a Grade</h2>
              <p className="text-sm text-slate-500">Choose which grade you want to enter marks for.</p>
            </div>
            {examGrades.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <p className="text-sm text-slate-500">No grades are assigned to this exam paper.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {examGrades.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGradeId(g.id)}
                    className="text-left p-4 rounded-xl border border-slate-200 bg-white hover:border-primary hover:shadow-md transition-all group"
                  >
                    <span className="font-bold text-slate-900 group-hover:text-primary transition-colors block">
                      {g.nameSi || g.nameEn}
                    </span>
                    {g.nameSi && (
                      <span className="text-xs text-slate-500 mt-1 block">{g.nameEn}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">
                Student List <span className="text-muted-foreground text-sm font-normal">({filteredStudents.length})</span>
              </h2>
              <Button 
                onClick={handleSave} 
                disabled={updateMarksMutation.isPending}
                className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-100 font-bold"
              >
                {updateMarksMutation.isPending ? "Saving..." : <><Save className="h-4 w-4 mr-2" /> Save Marks</>}
              </Button>
            </div>

            {isLoadingMarks ? (
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="h-16 animate-pulse bg-slate-100 rounded-lg" />
                ))}
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <p className="text-muted-foreground">No students found for this grade.</p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="px-4 py-3 text-left font-bold text-slate-600">Student</th>
                      <th className="px-4 py-3 text-center font-bold text-slate-600 w-24">Presence</th>
                      <th className="px-4 py-3 text-center font-bold text-slate-600 w-36">
                        Mark <span className="block text-[10px] font-normal text-slate-400">Enter / ↑ ↓ to move</span>
                      </th>
                      <th className="px-4 py-3 text-center font-bold text-slate-600">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filteredStudents.map((entry: any, rowIndex: number) => {
                      const studentId = entry.student.id || entry.student._id;
                      const localData = localMarks[studentId] || { mark: "", isPresent: true };
                      const isMarked = entry.markId !== null;

                      const handleMarkKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
                        if (e.key === "Enter" || e.key === "ArrowDown") {
                          e.preventDefault();
                          for (let next = rowIndex + 1; next < filteredStudents.length; next++) {
                            const el = document.querySelector<HTMLInputElement>(`input[data-mark-row="${next}"]:not(:disabled)`);
                            if (el) {
                              el.focus();
                              el.select();
                              break;
                            }
                          }
                        } else if (e.key === "ArrowUp") {
                          e.preventDefault();
                          for (let prev = rowIndex - 1; prev >= 0; prev--) {
                            const el = document.querySelector<HTMLInputElement>(`input[data-mark-row="${prev}"]:not(:disabled)`);
                            if (el) {
                              el.focus();
                              el.select();
                              break;
                            }
                          }
                        }
                      };

                      return (
                        <tr key={studentId} className={cn(
                          "hover:bg-slate-50/50 transition-colors",
                          !localData.isPresent && "bg-red-50/30"
                        )}>
                          <td className="px-4 py-3">
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-900">{entry.student.nameWithInitialsSi || `${entry.student.firstNameEn} ${entry.student.lastNameEn}`}</span>
                              <span className="text-xs text-muted-foreground font-medium">{entry.student.admissionNumber}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Button
                              variant={localData.isPresent ? "outline" : "destructive"}
                              size="sm"
                              className={cn(
                                "h-8 px-3 font-bold text-[10px] uppercase tracking-wider",
                                localData.isPresent && "border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 hover:border-red-100"
                              )}
                              onClick={() => handlePresenceToggle(studentId)}
                            >
                              {localData.isPresent ? "Present" : "Absent"}
                            </Button>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Input
                              type="number"
                              data-mark-row={rowIndex}
                              disabled={!localData.isPresent}
                              className={cn(
                                "h-9 w-24 mx-auto text-center font-bold bg-slate-50 border-none focus-visible:ring-indigo-500",
                                !localData.isPresent && "opacity-50"
                              )}
                              value={localData.mark}
                              onChange={(e) => handleMarkChange(studentId, e.target.value)}
                              onKeyDown={handleMarkKeyDown}
                              placeholder="0-100"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            {isMarked ? (
                              <Badge className="bg-emerald-50 text-emerald-700 border-none pointer-events-none">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Recorded
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-slate-400 border-slate-200 pointer-events-none">
                                Pending
                              </Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            
            <div className="flex justify-end pt-4">
              <Button 
                onClick={handleSave} 
                disabled={updateMarksMutation.isPending || !selectedGradeId}
                size="lg"
                className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-100 font-bold px-8"
              >
                {updateMarksMutation.isPending ? "Saving..." : "Save All Marks"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </LayoutController>
  );
}

export default function MarkExamPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen w-full flex items-center justify-center bg-slate-50">
        <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    }>
      <MarkExamContent />
    </Suspense>
  );
}
