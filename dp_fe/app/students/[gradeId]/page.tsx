"use client";

import { useRouter } from "next/navigation";
import { Users, ChevronLeft } from "lucide-react";

import { useState } from "react";
import { useGrades } from "@/hooks/useGrades";
import { useStudentsByGrade, useUpdateStudent } from "@/hooks/useStudents";
import { useSections } from "@/hooks/useSections";
import { Button } from "@/components/ui/button";
import {
  LayoutController,
  DynamicPageHeader,
} from "@/components/layout/dynamic";
import { StudentsMenu } from "@/components/students/students-menu";
import { StudentListView } from "@/components/students/student-list-view";
import { Student as MockStudent } from "@/lib/school-data";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { StudentForm } from "@/components/students/student-form";
import type { Student } from "@/types/models";
import { StudentExportDialog } from "@/components/students/student-export-dialog";

interface GradePageProps {
  params: {
    gradeId: string;
  };
}

export default function GradePage({ params }: GradePageProps) {
  const router = useRouter();
  const { gradeId } = params;
  const { data: grades = [] } = useGrades();
  const { data: sections = [] } = useSections();
  const [statusFilter, setStatusFilter] = useState("active");
  const [sexFilter, setSexFilter] = useState("all");
  const { data: students = [], isLoading } = useStudentsByGrade(gradeId, undefined, statusFilter, sexFilter === "all" ? undefined : sexFilter);
  const updateStudentMutation = useUpdateStudent();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  const grade = grades.find((g) => g.id === gradeId);

  if (!isLoading && !grade && grades.length > 0) {
    return (
      <LayoutController showMainMenu showHorizontalToolbar>
        <StudentsMenu />
        <div className="flex h-[60vh] items-center justify-center flex-col gap-4">
          <p className="text-lg font-semibold text-foreground">Grade not found</p>
          <Button onClick={() => router.push("/students")}>
            <ChevronLeft className="mr-2 h-4 w-4" /> Back to grades
          </Button>
        </div>
      </LayoutController>
    );
  }

  // Map real students to mock student interface
  const mappedStudents: MockStudent[] = students.map(s => ({
    id: s.id || (s as any)._id,
    gradeId: s.gradeId && typeof s.gradeId === 'object' ? (s.gradeId as any)._id || (s.gradeId as any).id : s.gradeId,
    admissionNumber: s.admissionNumber || "",
    firstName: s.firstNameSi || s.firstNameEn || "",
    lastName: s.lastNameSi || s.lastNameEn || "",
    nameWithInitialsSi: s.nameWithInitialsSi || "",
    email: s.email || "",
    dateOfBirth: s.dob || "",
    enrollmentDate: s.admissionDate || "",
    parentName: s.fatherNameEn || s.motherNameEn || "",
    parentPhone: s.fatherNumber || s.motherNumber || s.emergencyNumber || "",
    address: s.addressEn || s.addressSi || "",
    status: (s.status as any) || "active",
    academicPerformance: "average", // Default
    academicYear: s.academicYear || 2024,
    talents: [],
    notes: [],
    phoneNumber: s.phoneNum || s.emergencyNumber || s.whatsappNumber || s.fatherNumber || s.motherNumber || "",
    fullNameEn: s.fullNameEn || "",
    whatsappNumber: s.whatsappNumber || "",
    sex: s.sex || "",
    admissionYear: s.admissionYear || (s.admissionDate ? new Date(s.admissionDate).getFullYear() : undefined),
  }));

  const handleEditStudent = (student: MockStudent) => {
    // Find the real student object
    const realStudent = students.find(s => s.id === student.id);
    if (realStudent) {
      setEditingStudent(realStudent);
      setIsCreateModalOpen(true);
    }
  };

  const handleSaveStudent = (payload: any) => {
    if (editingStudent) {
      updateStudentMutation.mutate(
        { id: editingStudent.id, payload },
        {
          onSuccess: () => {
            setIsCreateModalOpen(false);
            setEditingStudent(null);
          },
        }
      );
    }
  };

  const onOpenChange = (open: boolean) => {
    setIsCreateModalOpen(open);
    if (!open) setEditingStudent(null);
  };

  return (
    <LayoutController showMainMenu showHorizontalToolbar>
      <StudentsMenu />

      <DynamicPageHeader
        title={`${grade?.nameSi || grade?.nameEn || "Grade"} - Students`}
        subtitle={isLoading ? "Loading students..." : `${students.length} students found in this grade.`}
        icon={Users}
        actions={
          <div className="flex gap-2">
            {grade && (
              <StudentExportDialog 
                endpoint={`/reports/grade/${gradeId}`} 
                filename={`student_list_${grade.nameEn.replace(/\s+/g, '_')}`}
                size="sm"
              />
            )}
            <Button variant="outline" size="sm" onClick={() => router.push("/students")}>
              <ChevronLeft className="mr-2 h-4 w-4" />
              Back to Grades
            </Button>
            <Sheet open={isCreateModalOpen} onOpenChange={onOpenChange}>
              <SheetContent className="w-full sm:w-[540px] overflow-y-auto">
                <SheetHeader>
                  <SheetTitle>Edit Student</SheetTitle>
                  <SheetDescription>Update the student&apos;s details.</SheetDescription>
                </SheetHeader>
                <div className="mt-6">
                  <StudentForm
                    grades={grades.map((g) => ({
                      id: g.id,
                      name: g.nameSi || g.nameEn,
                    }))}
                    sections={sections.map((s) => ({
                      id: s.id,
                      name: s.nameSi || s.nameEn,
                    }))}
                    onSubmit={handleSaveStudent}
                    isLoading={updateStudentMutation.isPending}
                    initialData={editingStudent || {}}
                  />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        }
      />

      <div className="p-4 sm:p-6">
        {isLoading ? (
          <div className="space-y-3">
            <div className="h-16 animate-pulse bg-slate-100 rounded-xl" />
            <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="h-12 animate-pulse bg-slate-100 rounded-lg" />
              ))}
            </div>
          </div>
        ) : (
          <StudentListView 
            students={mappedStudents} 
            gradeId={gradeId}
            onSelectStudent={(student) => router.push(`/students/${gradeId}/${student.id}`)}
            onHoverStudent={(student) => router.prefetch(`/students/${gradeId}/${student.id}`)}
            onEditStudent={handleEditStudent}
            onQuickUpdateStudent={(studentId, payload) =>
              updateStudentMutation.mutateAsync({ id: studentId, payload })
            }
            showGradeColumn={false}
            grades={grades.map(g => ({ id: g.id, name: g.nameSi || g.nameEn }))}
            showFilters={true}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            sexFilter={sexFilter}
            onSexChange={setSexFilter}
            itemsPerPage={50}
          />
        )}
      </div>
    </LayoutController>
  );
}
