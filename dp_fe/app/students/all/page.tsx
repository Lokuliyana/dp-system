"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Users, Download, Plus } from "lucide-react";

import { useStudents, useUpdateStudent } from "@/hooks/useStudents";
import { useGrades } from "@/hooks/useGrades";
import { useSections } from "@/hooks/useSections";
import { Button } from "@/components/ui/button";
import {
  LayoutController,
  DynamicPageHeader,
} from "@/components/layout/dynamic";
import { StudentsMenu } from "@/components/students/students-menu";
import { StudentListView } from "@/components/students/student-list-view";
import { BulkImportModal } from "@/components/students/bulk-import-modal";
import type { Student } from "@/types/models";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { StudentForm } from "@/components/students/student-form";

export default function UniversalStudentListPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sex, setSex] = useState("all");
  const [grade, setGrade] = useState("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  const { data: grades = [] } = useGrades();
  const { data: sections = [] } = useSections();

  const { data, isLoading } = useStudents({
    page,
    limit,
    search,
    status: status === "all" ? undefined : status,
    sex: sex === "all" ? undefined : sex,
    gradeId: grade === "all" ? undefined : grade,
  });

  const students = data?.items || [];
  const total = data?.total || 0;

  const updateStudentMutation = useUpdateStudent();

  const handleViewStudent = (student: Student) => {
    const gId = typeof student.gradeId === "object" && student.gradeId !== null
      ? (student.gradeId as any)._id || (student.gradeId as any).id
      : student.gradeId;
    router.push(`/students/${gId}/${student.id}`);
  };

  const handleEditStudent = (student: any) => {
    // student here is the MockStudent from the list view
    // We need to find the real student object from the API data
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
        title="Universal Student View"
        subtitle="Search and manage all students across the school."
        icon={Users}
        actions={[
          {
            type: "button",
            props: {
              variant: "outline",
              icon: Download,
              children: "Export",
              onClick: () => {}, // Define logic if needed
            },
          },
          {
            type: "custom",
            render: <BulkImportModal />,
          },
          {
            type: "button",
            props: {
              variant: "default",
              icon: Plus,
              children: "Add Student",
              onClick: () => router.push("/students/add"),
            },
          },
        ]}
      />


      <div className="p-4 sm:p-6 space-y-6">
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

        <StudentListView

          students={students.map(s => ({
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
            academicPerformance: "average",
            academicYear: s.academicYear || 2024,
            talents: [],
            notes: [],
            phoneNumber: s.phoneNum || s.emergencyNumber || s.whatsappNumber || s.fatherNumber || s.motherNumber || "",
            whatsappNumber: s.whatsappNumber || "",
            sex: s.sex || "",
            admissionYear: s.admissionYear || (s.admissionDate ? new Date(s.admissionDate).getFullYear() : undefined),
          }))}
          showGradeColumn={true}
          onSelectStudent={(s: any) => handleViewStudent(s)}
          onHoverStudent={(s: any) => {
            const gId = typeof s.gradeId === "object" && s.gradeId !== null ? s.gradeId._id || s.gradeId.id : s.gradeId;
            if (gId) router.prefetch(`/students/${gId}/${s.id}`);
          }}
          onEditStudent={(s: any) => handleEditStudent(s)}
          onQuickUpdateStudent={(studentId, payload) =>
            updateStudentMutation.mutateAsync({ id: studentId, payload })
          }
          totalItems={total}
          currentPage={page}
          onPageChange={setPage}
          itemsPerPage={limit}
          grades={grades.map(g => ({ id: g.id, name: g.nameSi || g.nameEn }))}
          showFilters={true}
          searchTerm={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          statusFilter={status}
          onStatusChange={(val) => {
            setStatus(val);
            setPage(1);
          }}
          sexFilter={sex}
          onSexChange={(val) => {
            setSex(val);
            setPage(1);
          }}
          gradeFilter={grade}
          onGradeChange={(val) => {
            setGrade(val);
            setPage(1);
          }}
        />
      </div>
    </LayoutController>
  );
}
