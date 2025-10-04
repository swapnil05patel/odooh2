import { requireAuth } from "@/lib/auth"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { ExpenseForm } from "@/components/expenses/expense-form"
import { ExpenseList } from "@/components/expenses/expense-list"
import { getExpenses } from "@/app/actions/expenses"

export default async function ExpensesPage() {
  const user = await requireAuth()
  const expenses = await getExpenses()

  return (
    <DashboardLayout user={user}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Expenses</h1>
            <p className="text-muted-foreground">Track and manage your expense claims</p>
          </div>
          <ExpenseForm companyCurrency={user.company.currency} />
        </div>

        <ExpenseList expenses={expenses} currency={user.company.currency} />
      </div>
    </DashboardLayout>
  )
}
