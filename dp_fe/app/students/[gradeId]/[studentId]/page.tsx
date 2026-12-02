"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Users, Save, Printer, Trash2, User, Calendar, FileText, Star, Trophy, LayoutDashboard, GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect } from "react";
import { toast } from "sonner";

import { useStudent360, useDeleteStudent, useUpdateStudent } from "@/hooks/useStudents";
import { useGrades } from "@/hooks/useGrades";
import { useClubPositions } from "@/hooks/useClubs";
import { Button } from "@/components/ui/button";
import {
  LayoutController,
  DynamicPageHeader,
} from "@/components/layout/dynamic";
import { StudentsMenu } from "@/components/students/students-menu";

import { StudentSummaryHeader } from "@/components/students/details/StudentSummaryHeader";

import { BasicInfoSection } from "@/components/students/tabs/BasicInfoSection";
import { AttendanceTab } from "@/components/students/tabs/AttendanceTab";
import { NotesTab } from "@/components/students/tabs/NotesTab";
import { TalentsSection } from "@/components/students/tabs/TalentsSection";
import { RolesAndActivitiesTab } from "@/components/students/tabs/RolesAndActivitiesTab";
import { OverviewTab } from "@/components/students/tabs/OverviewTab";
import { ExamsTab } from "@/components/students/tabs/ExamsTab";

import type { Student } from "@/types/models";

interface StudentPageProps {
  params: {
    gradeId: string;
    studentId: string;
  };
}

export default function StudentDetailPage({ params }: StudentPageProps) {
  const router = useRouter();
  const { gradeId, studentId } = params;

  const { data: grades = [] } = useGrades();
  const { data: student360, isLoading, refetch } = useStudent360(studentId);
  const { data: positions = [] } = useClubPositions();
  const deleteStudentMutation = useDeleteStudent(gradeId);

  const grade = grades.find((g) => g.id === gradeId);
  const [activeTab, setActiveTab] = useState<"overview" | "basic" | "attendance" | "exams" | "notes" | "talents" | "roles" | "behavior">("basic");
  const [formData, setFormData] = useState<Partial<Student>>({});
  const [isInitialized, setIsInitialized] = useState(false);

  const updateStudentMutation = useUpdateStudent();

  useEffect(() => {
    if (student360?.student && !isInitialized) {
      setFormData(student360.student);
      setIsInitialized(true);
    }
  }, [student360, isInitialized]);

  if (isLoading) {
    return (
      <LayoutController showMainMenu showHorizontalToolbar>
        <StudentsMenu />
        <DynamicPageHeader
          title="Student Profile"
          subtitle={`Grade: ${grade?.nameSi || grade?.nameEn || "Loading..."}`}
          icon={Users}
          actions={
            <Button variant="outline" size="sm" onClick={() => router.push(`/students/${gradeId}`)}>
              <ChevronLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          }
        />
        <div className="p-6 space-y-6">
          <div className="h-32 animate-pulse bg-white rounded-xl border border-slate-200" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-48 animate-pulse bg-white rounded-xl border border-slate-200" />
            <div className="h-48 animate-pulse bg-white rounded-xl border border-slate-200" />
          </div>
        </div>
      </LayoutController>
    );
  }

  if (!student360 || !student360.student) {
    return (
      <LayoutController showMainMenu showHorizontalToolbar>
        <StudentsMenu />
        <div className="flex h-[60vh] items-center justify-center flex-col gap-4">
          <p className="text-lg font-semibold">Student not found</p>
          <Button onClick={() => router.push(`/students/${gradeId}`)}>
            <ChevronLeft className="mr-2 h-4 w-4" />
            Back to student list
          </Button>
        </div>
      </LayoutController>
    );
  }

  const { student, attendance, notes, talents, houseHistory, competitions, clubs, prefectHistory } = student360;

  const handleSave = () => {
    // Clean data before sending to API
    const payload: any = { ...formData };
    
    // Ensure gradeId is a string ID
    if (payload.gradeId && typeof payload.gradeId === 'object') {
      payload.gradeId = payload.gradeId._id || payload.gradeId.id;
    }

    // Explicitly ensure photoUrl is passed if it exists in student or formData
    if (student.photoUrl && !payload.photoUrl) {
      payload.photoUrl = student.photoUrl;
    }

    // Remove read-only or complex fields that might break the backend
    delete payload._id;
    delete payload.id;
    delete payload.schoolId;
    delete payload.createdAt;
    delete payload.updatedAt;
    delete payload.notes;
    delete payload.emergencyContacts;

    updateStudentMutation.mutate({
      id: studentId,
      payload
    }, {
      onSuccess: () => {
        toast.success("Student updated successfully");
        refetch();
      },
      onError: (err: any) => {
        toast.error(err.message || "Failed to update student");
      }
    });
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this student?")) {
      deleteStudentMutation.mutate(studentId, {
        onSuccess: () => {
          router.push(`/students/${gradeId}`);
        },
      });
    }
  };

  const profileTabs: {
    id: typeof activeTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "basic", label: "Basic Info", icon: User },
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "attendance", label: "Attendance", icon: Calendar },
    { id: "exams", label: "Exam Marks", icon: GraduationCap },
    { id: "notes", label: "Notes", icon: FileText },
    { id: "talents", label: "Talents", icon: Star },
    { id: "roles", label: "House & Clubs", icon: Trophy },
  ];

  return (
    <LayoutController showMainMenu showHorizontalToolbar>
      <StudentsMenu />

      <DynamicPageHeader
        title={`${student.firstNameSi || student.firstNameEn} ${student.lastNameSi || student.lastNameEn}`}
        subtitle={`Grade: ${grade?.nameSi || grade?.nameEn || "Unknown"} • Admission No: ${student.admissionNumber}`}
        icon={Users}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push(`/students/${gradeId}`)}>
              <ChevronLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <Button 
              variant="default" 
              size="sm" 
              className="bg-green-600 hover:bg-green-700"
              onClick={handleSave}
              disabled={updateStudentMutation.isPending}
            >
              <Save className="mr-2 h-4 w-4" />
              {updateStudentMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
            <Button variant="outline" size="sm">
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          </div>
        }
      />

      <div className="p-4 md:p-6 space-y-6">
        <StudentSummaryHeader 
          student={{ ...student, ...formData } as Student} 
          gradeName={grade?.nameSi || grade?.nameEn}
          onUpdate={(updated) => {
            setFormData(prev => ({ ...prev, ...updated }));
          }}
        />

        {/* Labeled Profile Tabs (replaces icon-only vertical strip) */}
        <div className="border-b border-slate-200 bg-white rounded-t-xl px-2 pt-2">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {profileTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors rounded-t-lg",
                    isActive
                      ? "border-primary text-primary bg-primary/5 font-semibold"
                      : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2">
          {activeTab === "overview" && <OverviewTab data={student360} />}

          {activeTab === "basic" && (
            <BasicInfoSection 
              student={{ ...student, ...formData } as Student} 
              onSave={handleSave} 
              onChange={(updated) => setFormData(prev => ({ ...prev, ...updated }))}
            />
          )}

          {activeTab === "attendance" && <AttendanceTab data={student360} />}

          {activeTab === "exams" && <ExamsTab data={student360} />}

          {activeTab === "notes" && (
            <NotesTab
              notes={notes || []} // Use notes from 360 response (or student.notes)
              onAddNote={() => {}}
              onDeleteNote={() => {}}
            />
          )}

          {activeTab === "talents" && (
            <TalentsSection
              data={student360}
              onAddTalent={() => {}}
              onRemoveTalent={() => {}}
            />
          )}

          {activeTab === "roles" && (
            <RolesAndActivitiesTab data={student360} />
          )}
        </div>
      </div>
    </LayoutController>
  );
}
