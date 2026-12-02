"use client"

import { useState, useMemo } from "react"
import { type Student, GRADES } from "@/lib/school-data"
import { Card, CardContent } from "@/components/ui"
import { Button } from "@/components/ui"
import { Input } from "@/components/ui"
import { Badge } from "@/components/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui"
import { ChevronLeft, ChevronRight, Search, Mail, Phone, Calendar, MoreVertical, Eye, Edit, Table2, Save, X } from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { PermissionGuard } from "@/components/auth/permission-guard"

interface StudentListViewProps {
  students: Student[]
  gradeId?: string
  onSelectStudent?: (student: Student) => void
  onHoverStudent?: (student: Student) => void
  onEditStudent?: (student: Student) => void
  onQuickUpdateStudent?: (studentId: string, payload: Record<string, any>) => Promise<any>
  selectedStudentId?: string
  showGradeColumn?: boolean
  // Server-side pagination props
  totalItems?: number
  currentPage?: number
  onPageChange?: (page: number) => void
  itemsPerPage?: number
  grades?: { id: string; name: string }[]
  // External filter props
  showFilters?: boolean
  searchTerm?: string
  onSearchChange?: (value: string) => void
  statusFilter?: string
  onStatusChange?: (value: string) => void
  sexFilter?: string
  onSexChange?: (value: string) => void
  gradeFilter?: string
  onGradeChange?: (value: string) => void
}

export function StudentListView({ 
  students, 
  gradeId, 
  onSelectStudent, 
  onHoverStudent,
  onEditStudent,
  onQuickUpdateStudent,
  selectedStudentId,
  showGradeColumn = false,
  totalItems,
  currentPage: externalPage,
  onPageChange,
  itemsPerPage = 50,
  grades = GRADES,
  showFilters = false,
  searchTerm: externalSearchTerm,
  onSearchChange,
  statusFilter: externalStatusFilter,
  onStatusChange,
  sexFilter: externalSexFilter,
  onSexChange,
  gradeFilter: externalGradeFilter,
  onGradeChange,
}: StudentListViewProps) {
  const [internalSearchTerm, setInternalSearchTerm] = useState("")
  const [internalStatusFilter, setStatusFilter] = useState<string>("all")
  const [internalSexFilter, setSexFilter] = useState<string>("all")
  const [internalGradeFilter, setGradeFilter] = useState<string>("all")
  const [internalPage, setInternalPage] = useState(1)
  const [isQuickEditMode, setIsQuickEditMode] = useState(false)
  const [editedRows, setEditedRows] = useState<Record<string, { phoneNum?: string; status?: string; nameWithInitialsSi?: string }>>({})
  const [isSavingQuickEdits, setIsSavingQuickEdits] = useState(false)

  const handleFieldEdit = (studentId: string, field: "phoneNum" | "status" | "nameWithInitialsSi", value: string) => {
    setEditedRows(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], [field]: value },
    }))
  }

  const handleSaveQuickEdits = async () => {
    if (!onQuickUpdateStudent) return
    const entries = Object.entries(editedRows)
    if (entries.length === 0) return
    setIsSavingQuickEdits(true)
    try {
      await Promise.all(
        entries.map(([studentId, payload]) => onQuickUpdateStudent(studentId, payload))
      )
      toast.success(`Updated ${entries.length} student${entries.length > 1 ? "s" : ""}`)
      setEditedRows({})
      setIsQuickEditMode(false)
    } catch (err: any) {
      toast.error(err?.message || "Failed to save some changes")
    } finally {
      setIsSavingQuickEdits(false)
    }
  }

  const searchTerm = externalSearchTerm !== undefined ? externalSearchTerm : internalSearchTerm;
  const statusFilter = externalStatusFilter !== undefined ? externalStatusFilter : internalStatusFilter;
  const sexFilter = externalSexFilter !== undefined ? externalSexFilter : internalSexFilter;
  const gradeFilter = externalGradeFilter !== undefined ? externalGradeFilter : internalGradeFilter;

  const isServerSide = typeof totalItems === 'number' && typeof externalPage === 'number';
  const currentPage = isServerSide ? externalPage : internalPage;

  const grade = gradeId ? grades.find((g) => g.id === gradeId) : null

  // Filter students (Client-side only if not server-side)
  const filteredStudents = useMemo(() => {
    if (isServerSide) return students;

    let filtered = students;
    
    if (gradeId) {
      filtered = filtered.filter((s) => s.gradeId === gradeId)
    }

    // Apply search
    if (searchTerm) {
      filtered = filtered.filter(
        (s) =>
          (s.fullNameEn && s.fullNameEn.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (s.nameWithInitialsSi && s.nameWithInitialsSi.toLowerCase().includes(searchTerm.toLowerCase())) ||
          (s.whatsappNumber && s.whatsappNumber.includes(searchTerm)) ||
          s.admissionNumber.toString().includes(searchTerm),
      )
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((s) => s.status === statusFilter)
    }

    // Apply sex filter
    if (sexFilter !== "all") {
      filtered = filtered.filter((s) => s.sex === sexFilter)
    }

    // Apply grade filter (only if not already filtered by gradeId prop)
    if (!gradeId && gradeFilter !== "all") {
       filtered = filtered.filter((s) => {
         const sGradeId = typeof s.gradeId === 'object' ? (s.gradeId as any)._id || (s.gradeId as any).id : s.gradeId;
         return sGradeId === gradeFilter;
       })
    }

    return filtered
  }, [students, gradeId, searchTerm, statusFilter, sexFilter, gradeFilter, isServerSide])

  // Paginate (Client-side only)
  const totalPages = isServerSide 
    ? Math.ceil((totalItems || 0) / itemsPerPage)
    : Math.ceil(filteredStudents.length / itemsPerPage)

  const displayStudents = isServerSide
    ? students
    : filteredStudents.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  const handlePageChange = (newPage: number) => {
    if (isServerSide && onPageChange) {
      onPageChange(newPage);
    } else {
      setInternalPage(newPage);
    }
  }

  const getPerformanceBadgeColor = (performance: string) => {
    switch (performance) {
      case "excellent":
        return "bg-green-100 text-green-700"
      case "good":
        return "bg-blue-100 text-blue-700"
      case "average":
        return "bg-yellow-100 text-yellow-700"
      case "needs-improvement":
        return "bg-red-100 text-red-700"
      default:
        return "bg-slate-100 text-slate-700"
    }
  }

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-700"
      case "inactive":
        return "bg-gray-100 text-gray-700"
      case "transferred":
        return "bg-blue-100 text-blue-700"
      case "graduated":
        return "bg-purple-100 text-purple-700"
      default:
        return "bg-slate-100 text-slate-700"
    }
  }

  return (
    <div className="space-y-4">
      {/* Filters and Search */}
      {(!isServerSide || showFilters) && (
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Search */}
              <div className="lg:col-span-2 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search by name, admission no, or whatsapp..."
                  value={searchTerm}
                  onChange={(e) => {
                    if (onSearchChange) {
                      onSearchChange(e.target.value)
                    } else {
                      setInternalSearchTerm(e.target.value)
                      setInternalPage(1)
                    }
                  }}
                  className="pl-10"
                />
              </div>

              {/* Status Filter */}
              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  if (onStatusChange) {
                    onStatusChange(value)
                  } else {
                    setStatusFilter(value)
                    setInternalPage(1)
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>

              {/* Sex Filter */}
              <Select
                value={sexFilter}
                onValueChange={(value) => {
                  if (onSexChange) {
                    onSexChange(value)
                  } else {
                    setSexFilter(value)
                    setInternalPage(1)
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Genders</SelectItem>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                </SelectContent>
              </Select>

              {/* Grade Filter - only show if not already in grade context */}
              {!gradeId && (
                <Select
                  value={gradeFilter}
                  onValueChange={(value) => {
                    if (onGradeChange) {
                      onGradeChange(value)
                    } else {
                      setGradeFilter(value)
                      setInternalPage(1)
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Grade" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Grades</SelectItem>
                    {grades.map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Edit / Spreadsheet Mode Bar */}
      {onQuickUpdateStudent && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Table2 className="h-4 w-4 text-slate-500" />
            {isQuickEditMode ? (
              <span className="font-medium text-indigo-700">
                Quick Edit Mode active — edit phone numbers, names, or status directly in the table.
              </span>
            ) : (
              <span>Click a row to open full profile, or switch to Quick Edit to update rows inline.</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isQuickEditMode && Object.keys(editedRows).length > 0 && (
              <Button
                size="sm"
                onClick={handleSaveQuickEdits}
                disabled={isSavingQuickEdits}
                className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 gap-1.5"
              >
                <Save className="h-3.5 w-3.5" />
                {isSavingQuickEdits ? "Saving..." : `Save ${Object.keys(editedRows).length} Change${Object.keys(editedRows).length > 1 ? "s" : ""}`}
              </Button>
            )}
            <Button
              size="sm"
              variant={isQuickEditMode ? "outline" : "secondary"}
              className="h-8 gap-1.5"
              onClick={() => {
                if (isQuickEditMode) setEditedRows({})
                setIsQuickEditMode(!isQuickEditMode)
              }}
            >
              {isQuickEditMode ? <><X className="h-3.5 w-3.5" /> Exit Quick Edit</> : <><Table2 className="h-3.5 w-3.5" /> Quick Edit Mode</>}
            </Button>
          </div>
        </div>
      )}

      {/* Student List */}
      <Card>
        <CardContent className="p-0">
          <div className="w-full overflow-x-auto overflow-y-auto max-h-[600px] scrollbar-thin scrollbar-thumb-slate-200">
            <table className="w-full min-w-[1000px] border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900 whitespace-nowrap">Admission No</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900 whitespace-nowrap">Admit Year</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900 whitespace-nowrap">Name w/ Initials (Si)</th>
                  {showGradeColumn && (
                    <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900 whitespace-nowrap">Grade</th>
                  )}
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900 whitespace-nowrap">Phone</th>
                  {isQuickEditMode && (
                    <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900 whitespace-nowrap">Status</th>
                  )}
                  <th className="px-6 py-3 text-left text-sm font-semibold text-slate-900 whitespace-nowrap">DOB</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-900 whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody>
                {displayStudents.map((student) => {
                  const rowEdits = editedRows[student.id];
                  const isDirty = !!rowEdits;
                  return (
                  <tr
                    key={student.id}
                    className={`border-b border-slate-200 transition-colors ${
                      isQuickEditMode ? "" : "cursor-pointer"
                    } ${
                      isDirty
                        ? "bg-amber-50/60"
                        : selectedStudentId === student.id 
                          ? "bg-blue-50 hover:bg-blue-100" 
                          : student.status === "inactive" 
                            ? "bg-red-50 hover:bg-red-100" 
                            : "hover:bg-slate-50"
                    }`}
                    onMouseEnter={() => onHoverStudent?.(student)}
                    onClick={() => {
                      if (!isQuickEditMode) onSelectStudent?.(student)
                    }}
                  >
                    <td className="px-6 py-4 text-sm font-medium text-slate-900 w-32 whitespace-nowrap">{student.admissionNumber}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 w-24">{(student as any).admissionYear || "-"}</td>
                    <td className="px-6 py-4 text-sm text-slate-900 font-medium whitespace-nowrap">
                      {isQuickEditMode ? (
                        <Input
                          className="h-8 min-w-[200px] bg-white"
                          value={rowEdits?.nameWithInitialsSi ?? (student.nameWithInitialsSi || student.fullNameEn || "")}
                          onChange={(e) => handleFieldEdit(student.id, "nameWithInitialsSi", e.target.value)}
                        />
                      ) : (
                        student.nameWithInitialsSi || student.fullNameEn
                      )}
                    </td>
                    {showGradeColumn && (
                      <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">
                        {student.gradeId && typeof student.gradeId === 'object' 
                          ? student.gradeId.nameEn 
                          : grades.find(g => g.id === (typeof student.gradeId === 'object' ? student.gradeId?._id : student.gradeId))?.name || (typeof student.gradeId === 'string' ? student.gradeId : "-")}
                      </td>
                    )}
                    <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">
                      {isQuickEditMode ? (
                        <Input
                          className="h-8 w-36 bg-white"
                          value={rowEdits?.phoneNum ?? (student.phoneNumber || "")}
                          onChange={(e) => handleFieldEdit(student.id, "phoneNum", e.target.value)}
                          placeholder="07XXXXXXXX"
                        />
                      ) : (
                        <div className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {student.phoneNumber || "-"}
                        </div>
                      )}
                    </td>
                    {isQuickEditMode && (
                      <td className="px-6 py-4 text-sm whitespace-nowrap">
                        <Select
                          value={rowEdits?.status ?? student.status ?? "active"}
                          onValueChange={(val) => handleFieldEdit(student.id, "status", val)}
                        >
                          <SelectTrigger className="h-8 w-28 bg-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                    )}
                    <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {student.dateOfBirth ? format(new Date(student.dateOfBirth), "MMM d, yyyy") : "-"}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={(e) => {
                            e.stopPropagation()
                            onSelectStudent?.(student)
                          }}>
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </DropdownMenuItem>
                          <PermissionGuard permission="student.student.update">
                            <DropdownMenuItem onClick={(e) => {
                              e.stopPropagation()
                              onEditStudent?.(student)
                            }}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Student
                            </DropdownMenuItem>
                          </PermissionGuard>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {displayStudents.length === 0 && (
            <div className="py-12 text-center text-slate-600">No students found matching your filters.</div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-600">
            Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
            {Math.min(currentPage * itemsPerPage, isServerSide ? (totalItems || 0) : filteredStudents.length)} of {isServerSide ? totalItems : filteredStudents.length} students
          </p>
          <div className="flex gap-2">
            <Button
              onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              variant="outline"
              size="sm"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-3 py-2 text-sm font-medium">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              variant="outline"
              size="sm"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

