import { requireRole } from "@/lib/auth"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { ExpenseCharts } from "@/components/analytics/expense-charts"
import { getExpenseAnalytics } from "@/app/actions/analytics"

export default async function AnalyticsPage() {
  const user = await requireRole(["ADMIN", "MANAGER"])
  const analytics = await getExpenseAnalytics()

  return (
    <DashboardLayout user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
          <p className="text-muted-foreground">Insights into your expense management</p>
        </div>

        <ExpenseCharts data={analytics} />
      </div>
    </DashboardLayout>
  )
}
