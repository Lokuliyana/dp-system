const jwt = require('jsonwebtoken')
const env = require('../config/env')
const ApiError = require('../utils/apiError')

const PUBLIC_PATHS = [`${env.apiPrefix}/app-users/login`, `${env.apiPrefix}/app-users/refresh`]

function isPublicMobileEndpoint(req) {
  const p = req.path || ''
  const m = req.method
  if (m === 'GET') {
    return (
      p === `${env.apiPrefix}/grades` ||
      p === `${env.apiPrefix}/students` ||
      p === `${env.apiPrefix}/students/by-grade` ||
      /^\/api\/v1\/students\/[^/]+\/360$/.test(p) ||
      p.startsWith(`${env.apiPrefix}/students/`) && p.endsWith('/360') ||
      p === `${env.apiPrefix}/schools/config` ||
      p === `${env.apiPrefix}/organization-calendar` ||
      p === `${env.apiPrefix}/attendance/by-date` ||
      p === `${env.apiPrefix}/attendance/stats`
    )
  }
  if (m === 'POST' && p === `${env.apiPrefix}/attendance`) return true
  if (m === 'PATCH' && p.startsWith(`${env.apiPrefix}/attendance/`)) return true
  if (m === 'DELETE' && p.startsWith(`${env.apiPrefix}/attendance/`)) return true
  return false
}

module.exports = async (req, _res, next) => {
  // Always ignore preflight
  if (req.method === 'OPTIONS') return next()

  // Skip auth for public endpoints
  if (PUBLIC_PATHS.includes(req.originalUrl)) {
    req.user = null
    return next()
  }

  const header = req.headers.authorization

  if (!header?.startsWith('Bearer ')) {
    if (isPublicMobileEndpoint(req)) {
      const School = require('../models/system/school.model')
      const school = await School.findOne().select('_id').lean()
      req.user = {
        id: null,
        schoolId: school?._id || null,
        isPublicAccess: true,
        permissions: [],
      }
      return next()
    }
    return next(new ApiError(401, 'Authorization token required'))
  }

  const token = header.replace('Bearer ', '')

  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret)
    
    // Fetch full user to get latest permissions
    const AppUser = require('../models/system/appUser.model')
    require('../models/system/role.model') // Ensure Role model is registered for populate
    const user = await AppUser.findById(decoded.id).populate('roleIds').lean()

    
    if (!user) {
      return next(new ApiError(401, 'User not found'))
    }

    if (!user.isActive) {
      return next(new ApiError(401, 'User is inactive'))
    }

    // Since we use lean(), we need to manually set .id if controllers rely on it
    user.id = user._id.toString()
    req.user = user

    // Handle system roles for restrictions and permissions
    let systemRoles = user.roleIds || []
    if (systemRoles.length === 0 && user.roleId) {
      const Role = require('../models/system/role.model')
      const r = await Role.findById(user.roleId).lean()
      if (r) systemRoles = [r]
    }

    // Aggregrate permissions
    const P = require('../constants/permissions')
    const finalPermissions = new Set()
    
    // Add User's explicit permissions
    if (user.permissions) {
      user.permissions.forEach(p => finalPermissions.add(p))
    }

    // Add permissions from Roles
    let isSuperAdmin = false
    systemRoles.forEach(role => {
      if (role.name === 'superadmin') isSuperAdmin = true
      if (role.permissions) {
        role.permissions.forEach(p => finalPermissions.add(p))
      }
    })

    req.user.permissions = Array.from(finalPermissions)
    if (isSuperAdmin) req.user.role = 'superadmin'
    // console.log(`[AUTH] User ${user.name} aggregate permissions: ${req.user.permissions.length}`)

  /* REMOVED: Grade restrictions based on singleGraded roles
    const isSystemRestricted = systemRoles.length > 0 && systemRoles.every(r => r.singleGraded)
    // console.log(`[AUTH] isSystemRestricted: ${isSystemRestricted}, teacherId: ${user.teacherId}`)

    if (isSystemRestricted && user.teacherId) {
      const Teacher = require('../models/staff/teacher.model')
      const Grade = require('../models/system/grade.model')
      const StaffRole = require('../models/staff/staffRole.model')

      const teacher = await Teacher.findById(user.teacherId).lean()
      // console.log(`[AUTH] Teacher found: ${!!teacher}`)
      if (teacher) {
        // Fetch StaffRoles
        const staffRoles = await StaffRole.find({ _id: { $in: teacher.roleIds || [] } }).lean()
        // console.log(`[AUTH] Staff roles found: ${staffRoles.length}`)
        
        // A user is restricted if they have no staff roles OR all their staff roles are singleGraded.
        const isStaffRestricted = staffRoles.every(sr => sr.singleGraded)
        // console.log(`[AUTH] isStaffRestricted: ${isStaffRestricted}`)


        if (isStaffRestricted) {
          const gradeIds = new Set()

          // 1. Grades from StaffRoles
          staffRoles.forEach(sr => {
            sr.gradesEffected?.forEach(gid => gradeIds.add(gid.toString()))
          })

          // 2. Grade where teacher is Class Teacher
          const classGrades = await Grade.find({ classTeacherId: teacher._id }).select('_id').lean()
          classGrades.forEach(g => gradeIds.add(g._id.toString()))

          const finalGradeIds = Array.from(gradeIds)
          req.user.restrictedGradeIds = finalGradeIds
          console.log(`[AUTH] User ${user.name} restricted to grades: ${finalGradeIds.join(', ')}`)


          // Sync to DB if changed (optional optimization, but helps with user's request)
          const currentStored = (user.restrictedGradeIds || []).map(id => id.toString()).sort()
          const newOnes = [...finalGradeIds].sort()
          
          if (JSON.stringify(currentStored) !== JSON.stringify(newOnes)) {
            AppUser.updateOne({ _id: user._id }, { $set: { restrictedGradeIds: finalGradeIds } }).exec()
          }
        } else {
          // If not restricted anymore, clear it
          if (user.restrictedGradeIds?.length > 0) {
            AppUser.updateOne({ _id: user._id }, { $unset: { restrictedGradeIds: 1 } }).exec()
          }
          req.user.restrictedGradeIds = undefined
        }
      }
    } else if (user.restrictedGradeIds?.length > 0) {
      // Not restricted by roles, but has stored grades? Clear them.
      AppUser.updateOne({ _id: user._id }, { $unset: { restrictedGradeIds: 1 } }).exec()
      req.user.restrictedGradeIds = undefined
    }
    */
    
    // Explicitly clear restrictedGradeIds so downstream services don't use it
    req.user.restrictedGradeIds = undefined




    return next()

  } catch (err) {
    return next(new ApiError(401, 'Invalid or expired token'))
  }
}
