import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCurrency, formatDate } from "@/lib/utils"
import { Receipt } from "lucide-react"
import { EmptyState } from "@/components/ui/empty-state"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface Expense {
  id: string
  description: string
  amount: number
  category: string
  date: Date
  status: string
  user: {
    name: string
    email: string
  }
}

interface RecentExpensesProps {
  expenses: Expense[]
  userRole: string
}

export function RecentExpenses({ expenses, userRole }: RecentExpensesProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "text-chart-2"
      case "REJECTED":
        return "text-destructive"
      case "PENDING":
      case "IN_REVIEW":
        return "text-chart-4"
      default:
        return "text-muted-foreground"
    }
  }

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader>
        <CardTitle>Recent Expenses</CardTitle>
        <CardDescription>Latest expense submissions</CardDescription>
      </CardHeader>
      <CardContent>
        {expenses.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-border/50 bg-card/50 p-12 text-center backdrop-blur-sm">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
              <Receipt className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="mt-6 text-xl font-semibold">No expenses yet</h3>
            <p className="mt-2 text-sm text-muted-foreground">Start by submitting your first expense</p>
          </div>
        ) : (
          <div className="space-y-4">
            {expenses.map((expense) => (
              <div
                key={expense.id}
                className="flex items-center justify-between border-b border-border/50 pb-4 last:border-0 last:pb-0"
              >
                <div className="space-y-1">
                  <p className="text-sm font-medium leading-none">{expense.description}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{formatDate(expense.date)}</span>
                    <span>•</span>
                    <span>{expense.category}</span>
                    {userRole !== "EMPLOYEE" && (
                      <>
                        <span>•</span>
                        <span>{expense.user.name}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{formatCurrency(expense.amount, "USD")}</p>
                  <p className={`text-xs ${getStatusColor(expense.status)}`}>{expense.status}</p>
                </div>
              </div>
            ))}
            <Link href="/expenses">
              <Button variant="outline" className="w-full bg-transparent">
                View All Expenses
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
