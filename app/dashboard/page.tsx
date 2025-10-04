import { requireAuth } from "@/lib/auth"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { prisma } from "@/lib/prisma"
import { Receipt, CheckCircle, Clock, DollarSign, AlertCircle } from "lucide-react"
import { formatCurrency, calculatePercentageChange } from "@/lib/utils"
import { RecentExpenses } from "@/components/dashboard/recent-expenses"
import { ExpenseChart } from "@/components/dashboard/expense-chart"

export default async function DashboardPage() {
  const user = await requireAuth()

  let stats = {
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    totalAmount: 0,
    monthlyAmount: 0,
    previousMonthAmount: 0,
  }

  const now = new Date()
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const firstDayOfPreviousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastDayOfPreviousMonth = new Date(now.getFullYear(), now.getMonth(), 0)

  if (user.role === "EMPLOYEE") {
    const expenses = await prisma.expense.findMany({
      where: { userId: user.id },
    })

    const monthlyExpenses = expenses.filter((e) => e.date >= firstDayOfMonth)
    const previousMonthExpenses = expenses.filter(
      (e) => e.date >= firstDayOfPreviousMonth && e.date <= lastDayOfPreviousMonth,
    )

    stats = {
      total: expenses.length,
      pending: expenses.filter((e) => e.status === "PENDING" || e.status === "IN_REVIEW").length,
      approved: expenses.filter((e) => e.status === "APPROVED").length,
      rejected: expenses.filter((e) => e.status === "REJECTED").length,
      totalAmount: expenses.reduce((sum, e) => sum + e.amount, 0),
      monthlyAmount: monthlyExpenses.reduce((sum, e) => sum + e.amount, 0),
      previousMonthAmount: previousMonthExpenses.reduce((sum, e) => sum + e.amount, 0),
    }
  } else if (user.role === "MANAGER") {
    const pendingApprovals = await prisma.approvalFlow.count({
      where: {
        approverId: user.id,
        status: "PENDING",
      },
    })

    const managedUsers = await prisma.user.findMany({
      where: { managerId: user.id },
    })

    const managedUserIds = managedUsers.map((u) => u.id)
    const allExpenses = await prisma.expense.findMany({
      where: { companyId: user.companyId },
    })

    const teamExpenses = allExpenses.filter((e) => managedUserIds.includes(e.userId))
    const monthlyExpenses = teamExpenses.filter((e) => e.date >= firstDayOfMonth)
    const previousMonthExpenses = teamExpenses.filter(
      (e) => e.date >= firstDayOfPreviousMonth && e.date <= lastDayOfPreviousMonth,
    )

    stats = {
      total: teamExpenses.length,
      pending: pendingApprovals,
      approved: teamExpenses.filter((e) => e.status === "APPROVED").length,
      rejected: teamExpenses.filter((e) => e.status === "REJECTED").length,
      totalAmount: teamExpenses.reduce((sum, e) => sum + e.amount, 0),
      monthlyAmount: monthlyExpenses.reduce((sum, e) => sum + e.amount, 0),
      previousMonthAmount: previousMonthExpenses.reduce((sum, e) => sum + e.amount, 0),
    }
  } else if (user.role === "ADMIN") {
    const allExpenses = await prisma.expense.findMany({
      where: { companyId: user.companyId },
    })

    const monthlyExpenses = allExpenses.filter((e) => e.date >= firstDayOfMonth)
    const previousMonthExpenses = allExpenses.filter(
      (e) => e.date >= firstDayOfPreviousMonth && e.date <= lastDayOfPreviousMonth,
    )

    stats = {
      total: allExpenses.length,
      pending: allExpenses.filter((e) => e.status === "PENDING" || e.status === "IN_REVIEW").length,
      approved: allExpenses.filter((e) => e.status === "APPROVED").length,
      rejected: allExpenses.filter((e) => e.status === "REJECTED").length,
      totalAmount: allExpenses.reduce((sum, e) => sum + e.amount, 0),
      monthlyAmount: monthlyExpenses.reduce((sum, e) => sum + e.amount, 0),
      previousMonthAmount: previousMonthExpenses.reduce((sum, e) => sum + e.amount, 0),
    }
  }

  const percentageChange = calculatePercentageChange(stats.monthlyAmount, stats.previousMonthAmount)
  const isPositive = percentageChange > 0

  const recentExpensesQuery =
    user.role === "EMPLOYEE"
      ? { userId: user.id }
      : user.role === "MANAGER"
        ? {
            userId: {
              in: (
                await prisma.user.findMany({
                  where: { managerId: user.id },
                  select: { id: true },
                })
              ).map((u) => u.id),
            },
          }
        : { companyId: user.companyId }

  const recentExpenses = await prisma.expense.findMany({
    where: recentExpensesQuery,
    include: {
      user: {
        select: {
          name: true,
          email: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  })

  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)
  const chartExpenses = await prisma.expense.findMany({
    where: {
      ...(user.role === "EMPLOYEE"
        ? { userId: user.id }
        : user.role === "MANAGER"
          ? {
              userId: {
                in: (
                  await prisma.user.findMany({
                    where: { managerId: user.id },
                    select: { id: true },
                  })
                ).map((u) => u.id),
              },
            }
          : { companyId: user.companyId }),
      date: { gte: sixMonthsAgo },
    },
  })

  const statCards = [
    {
      title: "Total Expenses",
      value: stats.total,
      description: user.role === "EMPLOYEE" ? "Your expenses" : "Team expenses",
      icon: Receipt,
      color: "text-muted-foreground",
    },
    {
      title: "This Month",
      value: formatCurrency(stats.monthlyAmount, "USD"),
      description: `${isPositive ? "+" : ""}${percentageChange.toFixed(1)}% from last month`,
      icon: DollarSign,
      color: isPositive ? "text-destructive" : "text-chart-2",
      trend: isPositive ? "up" : "down",
    },
    {
      title: "Pending",
      value: stats.pending,
      description: user.role === "MANAGER" ? "Awaiting your approval" : "In review",
      icon: Clock,
      color: "text-chart-4",
    },
    {
      title: "Approved",
      value: stats.approved,
      description: "Successfully approved",
      icon: CheckCircle,
      color: "text-chart-2",
    },
  ]

  return (
    <DashboardLayout user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {user.name}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => {
            const Icon = stat.icon
            return (
              <Card
                key={stat.title}
                className="border-border/50 bg-card/50 backdrop-blur-sm transition-all hover:border-border hover:shadow-lg"
              >
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                  <Icon className={`h-4 w-4 ${stat.color}`} />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  <p className="text-xs text-muted-foreground">{stat.description}</p>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <ExpenseChart expenses={chartExpenses} />
          <RecentExpenses expenses={recentExpenses} userRole={user.role} />
        </div>

        {stats.pending > 0 && user.role === "MANAGER" && (
          <Card className="border-chart-4/50 bg-chart-4/10">
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-chart-4" />
                <CardTitle>Action Required</CardTitle>
              </div>
              <CardDescription>You have {stats.pending} expense(s) waiting for your approval</CardDescription>
            </CardHeader>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
