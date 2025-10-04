"use server"

import { requireRole } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { hashPassword } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export async function getUsers() {
  const user = await requireRole(["ADMIN"])

  const users = await prisma.user.findMany({
    where: { companyId: user.companyId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      managerId: true,
      createdAt: true,
      manager: {
        select: {
          name: true,
        },
      },
    },
  })

  return users
}

export async function createUser(formData: FormData) {
  const user = await requireRole(["ADMIN"])

  const name = formData.get("name") as string
  const email = formData.get("email") as string
  const password = formData.get("password") as string
  const role = formData.get("role") as string
  const managerId = formData.get("managerId") as string

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  })

  if (existingUser) {
    return { error: "User with this email already exists" }
  }

  const hashedPassword = await hashPassword(password)

  await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role,
      managerId: managerId || undefined,
      companyId: user.companyId,
    },
  })

  await prisma.auditLog.create({
    data: {
      action: "USER_CREATED",
      details: `User ${name} created with role ${role}`,
      userId: user.id,
    },
  })

  revalidatePath("/dashboard/users")
  return { success: true }
}

export async function updateUserRole(userId: string, role: string) {
  const user = await requireRole(["ADMIN"])

  await prisma.user.update({
    where: { id: userId },
    data: { role },
  })

  await prisma.auditLog.create({
    data: {
      action: "USER_ROLE_UPDATED",
      details: `User role updated to ${role}`,
      userId: user.id,
    },
  })

  revalidatePath("/dashboard/users")
  return { success: true }
}

export async function deleteUser(userId: string) {
  const user = await requireRole(["ADMIN"])

  if (userId === user.id) {
    return { error: "Cannot delete your own account" }
  }

  await prisma.user.delete({
    where: { id: userId },
  })

  await prisma.auditLog.create({
    data: {
      action: "USER_DELETED",
      details: `User deleted`,
      userId: user.id,
    },
  })

  revalidatePath("/dashboard/users")
  return { success: true }
}

export async function getApprovalRules() {
  const user = await requireRole(["ADMIN"])

  const rules = await prisma.approvalRule.findMany({
    where: { companyId: user.companyId },
    orderBy: { sequence: "asc" },
  })

  return rules
}

export async function createApprovalRule(formData: FormData) {
  const user = await requireRole(["ADMIN"])

  const name = formData.get("name") as string
  const type = formData.get("type") as string
  const approverIds = formData.get("approverIds") as string
  const sequence = Number.parseInt(formData.get("sequence") as string)

  await prisma.approvalRule.create({
    data: {
      name,
      type,
      approverIds,
      sequence,
      companyId: user.companyId,
    },
  })

  await prisma.auditLog.create({
    data: {
      action: "APPROVAL_RULE_CREATED",
      details: `Approval rule ${name} created`,
      userId: user.id,
    },
  })

  revalidatePath("/dashboard/settings")
  return { success: true }
}

export async function deleteApprovalRule(ruleId: string) {
  const user = await requireRole(["ADMIN"])

  await prisma.approvalRule.delete({
    where: { id: ruleId },
  })

  await prisma.auditLog.create({
    data: {
      action: "APPROVAL_RULE_DELETED",
      details: `Approval rule deleted`,
      userId: user.id,
    },
  })

  revalidatePath("/dashboard/settings")
  return { success: true }
}

export async function getAuditLogs(limit = 50) {
  const user = await requireRole(["ADMIN"])

  const logs = await prisma.auditLog.findMany({
    where: {
      user: {
        companyId: user.companyId,
      },
    },
    include: {
      user: {
        select: {
          name: true,
          email: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  })

  return logs
}
