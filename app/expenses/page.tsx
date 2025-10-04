import { requireAuth, requirePermission } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { ExpensesClient } from "./expenses-client"

export default async function ExpensesPage() {
  const user = await requireAuth()
  await requirePermission("view_expenses")

  const where: any = {
    companyId: user.companyId,
  }

  if (user.role === "EMPLOYEE") {
    where.userId = user.id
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

  const categories = await prisma.expense.findMany({
    where: { companyId: user.companyId },
    select: { category: true },
    distinct: ["category"],
  })

  const uniqueCategories = categories.map((c) => c.category)

  return (
    <div className="container mx-auto py-8">
      <ExpensesClient initialExpenses={expenses} categories={uniqueCategories} userRole={user.role} userId={user.id} />
    </div>
  )
}
