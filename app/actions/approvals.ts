"use server"

import { requireAuth, requireRole } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function getPendingApprovals() {
  const user = await requireRole(["MANAGER", "ADMIN"])

  const approvals = await prisma.approvalFlow.findMany({
    where: {
      approverId: user.id,
      status: "PENDING",
    },
    include: {
      expense: {
        include: {
          user: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  })

  return approvals
}

export async function approveExpense(approvalFlowId: string, comments?: string) {
  const user = await requireRole(["MANAGER", "ADMIN"])

  const approvalFlow = await prisma.approvalFlow.findUnique({
    where: { id: approvalFlowId },
    include: {
      expense: true,
    },
  })

  if (!approvalFlow || approvalFlow.approverId !== user.id) {
    return { error: "Approval not found or unauthorized" }
  }

  if (approvalFlow.status !== "PENDING") {
    return { error: "Approval already processed" }
  }

  // Update approval flow
  await prisma.approvalFlow.update({
    where: { id: approvalFlowId },
    data: {
      status: "APPROVED",
      comments,
      approvedAt: new Date(),
    },
  })

  // Check if all approvals in the sequence are complete
  const allApprovals = await prisma.approvalFlow.findMany({
    where: {
      expenseId: approvalFlow.expenseId,
      sequence: approvalFlow.sequence,
    },
  })

  const allApproved = allApprovals.every((a) => a.status === "APPROVED")

  if (allApproved) {
    // Check if there are more sequences
    const nextSequence = await prisma.approvalFlow.findFirst({
      where: {
        expenseId: approvalFlow.expenseId,
        sequence: { gt: approvalFlow.sequence },
      },
    })

    if (!nextSequence) {
      // No more sequences, mark expense as approved
      await prisma.expense.update({
        where: { id: approvalFlow.expenseId },
        data: { status: "APPROVED" },
      })

      await prisma.auditLog.create({
        data: {
          action: "EXPENSE_APPROVED",
          details: `Expense approved by ${user.name}`,
          userId: user.id,
          expenseId: approvalFlow.expenseId,
        },
      })
    }
  }

  revalidatePath("/dashboard/approvals")
  return { success: true }
}

export async function rejectExpense(approvalFlowId: string, comments: string) {
  const user = await requireRole(["MANAGER", "ADMIN"])

  const approvalFlow = await prisma.approvalFlow.findUnique({
    where: { id: approvalFlowId },
    include: {
      expense: true,
    },
  })

  if (!approvalFlow || approvalFlow.approverId !== user.id) {
    return { error: "Approval not found or unauthorized" }
  }

  if (approvalFlow.status !== "PENDING") {
    return { error: "Approval already processed" }
  }

  // Update approval flow
  await prisma.approvalFlow.update({
    where: { id: approvalFlowId },
    data: {
      status: "REJECTED",
      comments,
      approvedAt: new Date(),
    },
  })

  // Mark expense as rejected
  await prisma.expense.update({
    where: { id: approvalFlow.expenseId },
    data: { status: "REJECTED" },
  })

  // Mark all other pending approvals for this expense as cancelled
  await prisma.approvalFlow.updateMany({
    where: {
      expenseId: approvalFlow.expenseId,
      status: "PENDING",
    },
    data: {
      status: "REJECTED",
    },
  })

  await prisma.auditLog.create({
    data: {
      action: "EXPENSE_REJECTED",
      details: `Expense rejected by ${user.name}: ${comments}`,
      userId: user.id,
      expenseId: approvalFlow.expenseId,
    },
  })

  revalidatePath("/dashboard/approvals")
  return { success: true }
}

export async function getApprovalHistory(expenseId: string) {
  const user = await requireAuth()

  const expense = await prisma.expense.findUnique({
    where: { id: expenseId },
  })

  if (!expense) {
    return { error: "Expense not found" }
  }

  // Check authorization
  if (user.role === "EMPLOYEE" && expense.userId !== user.id) {
    return { error: "Unauthorized" }
  }

  const approvals = await prisma.approvalFlow.findMany({
    where: { expenseId },
    include: {
      approver: {
        select: {
          name: true,
          email: true,
        },
      },
    },
    orderBy: [{ sequence: "asc" }, { createdAt: "asc" }],
  })

  return { approvals }
}
