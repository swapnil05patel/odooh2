"use server"

import { requireAuth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { subMonths, format } from "date-fns"

export async function getExpenseAnalytics() {
  const user = await requireAuth()

  // Get expenses for the last 6 months
  const sixMonthsAgo = subMonths(new Date(), 6)
  const expenses = await prisma.expense.findMany({
    where: {
      companyId: user.companyId,
      createdAt: { gte: sixMonthsAgo },
    },
    include: {
      user: true,
    },
  })

  // Group by month
  const monthlyData = expenses.reduce(
    (acc, expense) => {
      const month = format(expense.createdAt, "MMM yyyy")
      if (!acc[month]) {
        acc[month] = { month, total: 0, count: 0, approved: 0, rejected: 0, pending: 0 }
      }
      acc[month].total += expense.amount
      acc[month].count += 1
      if (expense.status === "APPROVED") acc[month].approved += expense.amount
      if (expense.status === "REJECTED") acc[month].rejected += expense.amount
      if (expense.status === "PENDING" || expense.status === "IN_REVIEW") acc[month].pending += expense.amount
      return acc
    },
    {} as Record<
      string,
      { month: string; total: number; count: number; approved: number; rejected: number; pending: number }
    >,
  )

  // Group by category
  const categoryData = expenses.reduce(
    (acc, expense) => {
      if (!acc[expense.category]) {
        acc[expense.category] = { category: expense.category, total: 0, count: 0 }
      }
      acc[expense.category].total += expense.amount
      acc[expense.category].count += 1
      return acc
    },
    {} as Record<string, { category: string; total: number; count: number }>,
  )

  // Top spenders
  const userSpending = expenses.reduce(
    (acc, expense) => {
      if (!acc[expense.userId]) {
        acc[expense.userId] = { name: expense.user?.name || "Unknown", total: 0, count: 0 }
      }
      acc[expense.userId].total += expense.amount
      acc[expense.userId].count += 1
      return acc
    },
    {} as Record<string, { name: string; total: number; count: number }>,
  )

  // Approval rate
  const totalExpenses = expenses.length
  const approvedExpenses = expenses.filter((e) => e.status === "APPROVED").length
  const approvalRate = totalExpenses > 0 ? (approvedExpenses / totalExpenses) * 100 : 0

  return {
    monthlyTrends: Object.values(monthlyData).sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime()),
    categoryBreakdown: Object.values(categoryData).sort((a, b) => b.total - a.total),
    topSpenders: Object.values(userSpending)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5),
    approvalRate: Math.round(approvalRate),
    totalSpent: expenses.reduce((sum, e) => sum + e.amount, 0),
    averageExpense: totalExpenses > 0 ? expenses.reduce((sum, e) => sum + e.amount, 0) / totalExpenses : 0,
  }
}
