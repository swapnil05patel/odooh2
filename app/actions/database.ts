"use server"

import { requireRole } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function getDatabaseStats() {
  const user = await requireRole(["ADMIN"])

  const stats = {
    users: await prisma.user.count(),
    companies: await prisma.company.count(),
    expenses: await prisma.expense.count(),
    clients: await prisma.client.count(),
    approvalRules: await prisma.approvalRule.count(),
    approvalFlows: await prisma.approvalFlow.count(),
    auditLogs: await prisma.auditLog.count(),
  }

  return stats
}

export async function getAllTableData(tableName: string) {
  const user = await requireRole(["ADMIN"])

  const tableMap: Record<string, any> = {
    users: prisma.user,
    companies: prisma.company,
    expenses: prisma.expense,
    clients: prisma.client,
    approvalRules: prisma.approvalRule,
    approvalFlows: prisma.approvalFlow,
    auditLogs: prisma.auditLog,
  }

  const table = tableMap[tableName]
  if (!table) {
    throw new Error("Invalid table name")
  }

  const data = await table.findMany()
  return data
}

export async function exportDatabase() {
  const user = await requireRole(["ADMIN"])

  const data = {
    users: await prisma.user.findMany(),
    companies: await prisma.company.findMany(),
    expenses: await prisma.expense.findMany(),
    clients: await prisma.client.findMany(),
    approvalRules: await prisma.approvalRule.findMany(),
    approvalFlows: await prisma.approvalFlow.findMany(),
    auditLogs: await prisma.auditLog.findMany(),
    exportedAt: new Date().toISOString(),
  }

  return data
}

export async function clearTable(tableName: string) {
  const user = await requireRole(["ADMIN"])

  // Don't allow clearing users or companies table
  if (tableName === "users" || tableName === "companies") {
    throw new Error("Cannot clear users or companies table")
  }

  const tableMap: Record<string, any> = {
    expenses: prisma.expense,
    clients: prisma.client,
    approvalRules: prisma.approvalRule,
    approvalFlows: prisma.approvalFlow,
    auditLogs: prisma.auditLog,
  }

  const table = tableMap[tableName]
  if (!table) {
    throw new Error("Invalid table name")
  }

  // Get all records and delete them
  const records = await table.findMany()
  for (const record of records) {
    await table.delete({ where: { id: record.id } })
  }

  // Create audit log
  await prisma.auditLog.create({
    data: {
      action: "TABLE_CLEARED",
      details: `Table ${tableName} cleared by admin`,
      userId: user.id,
    },
  })

  return { success: true }
}
