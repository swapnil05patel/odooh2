"use server"
// Fetch expenses for the current user (Employee), managed users (Manager), or all company (Admin)
export async function getExpenses() {
  const user = await requireAuth();
  let where: any = { companyId: user.companyId };
  if (user.role === "EMPLOYEE") {
    where = { ...where, userId: user.id };
  } else if (user.role === "MANAGER") {
    // Get all users managed by this manager
    const managedUsers = await prisma.user.findMany({
      where: { companyId: user.companyId, managerId: user.id },
      select: { id: true },
    });
    const managedUserIds = managedUsers.map((u) => u.id);
    where = { ...where, userId: { in: managedUserIds } };
  }
  return prisma.expense.findMany({
    where,
    include: {
      user: { select: { name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { requireAuth, requirePermission } from "@/lib/auth"
import { handleError, validateRequired, validateNumber, ValidationError } from "@/lib/error-handler"
import { Expense } from "@prisma/client"

export async function createExpense(formData: FormData) {
  try {
    const user = await requireAuth()
  await requirePermission("create_expense")

    const description = formData.get("description") as string
    const amountStr = formData.get("amount") as string
    const category = formData.get("category") as string
    const date = formData.get("date") as string

    validateRequired(description, "Description")
    validateRequired(amountStr, "Amount")
    validateRequired(category, "Category")
    validateRequired(date, "Date")

    const amount = Number.parseFloat(amountStr)
    validateNumber(amount, "Amount", 0.01)

    const expense = await prisma.expense.create({
      data: {
        description,
        amount,
        category,
        date: new Date(date),
        userId: user.id,
        companyId: user.companyId,
        status: "PENDING", // Default status
      },
    });

    await triggerApprovalFlow(expense);

    revalidatePath("/dashboard")
    revalidatePath("/expenses")
    return { success: true, expense }
  } catch (error) {
    return handleError(error)
  }
}

async function triggerApprovalFlow(expense: Expense) {
  const approvalRules = await prisma.approvalRule.findMany({
    where: {
      companyId: expense.companyId,
      OR: [
        { threshold: null },
        { threshold: { lte: expense.amount } },
      ],
    },
    orderBy: {
      sequence: 'asc',
    },
  });

  if (approvalRules.length === 0) {
    // If no rules, auto-approve
    await prisma.expense.update({
      where: { id: expense.id },
      data: { status: "APPROVED" },
    });
    return;
  }

  for (const rule of approvalRules) {
    if (rule.approverIds) {
      const approverIds = rule.approverIds.split(',');
      for (const approverId of approverIds) {
        await prisma.approvalFlow.create({
          data: {
            expenseId: expense.id,
            approverId: approverId.trim(),
            status: "PENDING",
            sequence: rule.sequence,
          },
        });
      }
    }
  }

  await prisma.expense.update({
    where: { id: expense.id },
    data: { status: "IN_REVIEW" },
  });
}

export async function updateExpense(id: string, formData: FormData) {
  try {
    const user = await requireAuth()
  await requirePermission("edit_own_expense")

    const existingExpense = await prisma.expense.findUnique({
      where: { id },
    })

    if (!existingExpense) {
      throw new ValidationError("Expense not found")
    }

    if (existingExpense.userId !== user.id && user.role !== "ADMIN") {
      throw new ValidationError("You can only edit your own expenses")
    }

    const description = formData.get("description") as string
    const amountStr = formData.get("amount") as string
    const category = formData.get("category") as string
    const date = formData.get("date") as string

    validateRequired(description, "Description")
    validateRequired(amountStr, "Amount")
    validateRequired(category, "Category")
    validateRequired(date, "Date")

    const amount = Number.parseFloat(amountStr)
    validateNumber(amount, "Amount", 0.01)

    const expense = await prisma.expense.update({
      where: { id },
      data: {
        description,
        amount,
        category,
        date: new Date(date),
      },
    })

    revalidatePath("/dashboard")
    revalidatePath("/expenses")
    return { success: true, expense }
  } catch (error) {
    return handleError(error)
  }
}

export async function deleteExpense(id: string) {
  try {
    const user = await requireAuth()
  await requirePermission("delete_own_expense")

    const existingExpense = await prisma.expense.findUnique({
      where: { id },
    })

    if (!existingExpense) {
      throw new ValidationError("Expense not found")
    }

    if (existingExpense.userId !== user.id && user.role !== "ADMIN") {
      throw new ValidationError("You can only delete your own expenses")
    }

    await prisma.expense.delete({
      where: { id: id },
    })

    revalidatePath("/dashboard")
    revalidatePath("/expenses")
    return { success: true }
  } catch (error) {
    return handleError(error)
  }
}

export async function bulkDeleteExpenses(ids: string[]) {
  try {
    const user = await requireAuth()
  await requirePermission("delete_own_expense")

    validateRequired(ids, "Expense IDs")

    if (ids.length === 0) {
      throw new ValidationError("No expenses selected")
    }

    // Check ownership for non-admins
    if (user.role !== "ADMIN") {
      const expenses = await prisma.expense.findMany({
        where: { id: { in: ids } },
        select: { userId: true },
      })

      const allOwned = expenses.every((exp) => exp.userId === user.id)
      if (!allOwned) {
        throw new ValidationError("You can only delete your own expenses")
      }
    }

    await prisma.expense.deleteMany({
      where: { id: { in: ids } },
    })

    revalidatePath("/dashboard")
    revalidatePath("/expenses")
    return { success: true, count: ids.length }
  } catch (error) {
    return handleError(error)
  }
}

export async function getExpensesForExport(filters?: {
  startDate?: string
  endDate?: string
  category?: string
}) {
  try {
    const user = await requireAuth()
  await requirePermission("view_expenses")

    const where: any = {
      companyId: user.companyId,
    }

    if (user.role === "EMPLOYEE") {
      where.userId = user.id
    }

    if (filters?.startDate) {
      where.date = { ...where.date, gte: new Date(filters.startDate) }
    }

    if (filters?.endDate) {
      where.date = { ...where.date, lte: new Date(filters.endDate) }
    }

    if (filters?.category) {
      where.category = filters.category
    }

    const expenses = await prisma.expense.findMany({
      where,
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
      orderBy: { date: "desc" },
    })

    return {
      success: true,
      data: expenses.map((exp) => ({
        id: exp.id,
        description: exp.description,
        amount: exp.amount,
        category: exp.category,
        date: exp.date.toISOString(),
        userName: exp.user?.name ?? "",
        userEmail: exp.user?.email ?? "",
        createdAt: exp.createdAt.toISOString(),
      })),
    }
  } catch (error) {
    return handleError(error)
  }
}
