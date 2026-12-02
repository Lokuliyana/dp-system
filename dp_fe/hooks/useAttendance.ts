import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { attendanceService } from "@/services/masterdata/attendance.service"
import { qk } from "@/lib/queryKeys"

export function useAttendanceByDate(date: string, gradeId?: string) {
  return useQuery({
    queryKey: qk.attendance.byDate(date, gradeId),
    queryFn: () => attendanceService.listByDate(date, gradeId),
    enabled: !!date && !!gradeId,
  })
}

export function useAttendanceByStudent(studentId: string, startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: qk.attendance.byStudent(studentId),
    queryFn: () => attendanceService.listByStudent(studentId, startDate, endDate),
    enabled: !!studentId,
  })
}

export function useMarkAttendance(date: string, gradeId?: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: attendanceService.mark,
    onSuccess: (created) => {
      qc.setQueryData(qk.attendance.byDate(date, gradeId), (old: any[] = []) => {
        const filtered = old.filter((a) => a.studentId !== created.studentId)
        return [...filtered, created]
      })
      qc.invalidateQueries({ queryKey: qk.attendance.byDate(date, gradeId) })
    },
  })
}

export function useUpdateAttendance(date: string, gradeId?: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: "present" | "absent" }) =>
      attendanceService.update(id, status),
    onSuccess: (updated) => {
      const updatedId = updated.id || (updated as any)._id
      qc.setQueryData(qk.attendance.byDate(date, gradeId), (old: any[] = []) =>
        old.map((a) => ((a.id || a._id) === updatedId ? updated : a))
      )
      qc.invalidateQueries({ queryKey: qk.attendance.byDate(date, gradeId) })
    },
  })
}

export function useDeleteAttendance(date: string, gradeId?: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => attendanceService.remove(id),
    onSuccess: (_res, deletedId) => {
      qc.setQueryData(qk.attendance.byDate(date, gradeId), (old: any[] = []) =>
        old.filter((a) => (a.id || a._id) !== deletedId)
      )
      qc.invalidateQueries({ queryKey: qk.attendance.byDate(date, gradeId) })
    },
  })
}

export function useAttendanceStats(startDate: string, endDate: string, gradeId?: string) {
  return useQuery({
    queryKey: ["attendance", "stats", startDate, endDate, gradeId],
    queryFn: () => attendanceService.getStats(startDate, endDate, gradeId),
    enabled: !!startDate && !!endDate,
  })
}

export function useAttendanceByRange(startDate: string, endDate: string, gradeId?: string) {
  return useQuery({
    queryKey: ["attendance", "range", startDate, endDate, gradeId],
    queryFn: () => attendanceService.listByRange(startDate, endDate, gradeId),
    enabled: !!startDate && !!endDate && !!gradeId,
  })
}
export function useAttendanceDashboard(startDate: string, endDate: string) {
  return useQuery({
    queryKey: ["attendance", "dashboard", startDate, endDate],
    queryFn: () => attendanceService.getDashboardStats(startDate, endDate),
    enabled: !!startDate && !!endDate,
  })
}
