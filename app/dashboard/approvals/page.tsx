import { requireRole } from "@/lib/auth"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { ApprovalCard } from "@/components/approvals/approval-card"
import { getPendingApprovals } from "@/app/actions/approvals"

export default async function ApprovalsPage() {
  const user = await requireRole(["MANAGER", "ADMIN"])
  const approvals = await getPendingApprovals()

  return (
    <DashboardLayout user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pending Approvals</h1>
          <p className="text-muted-foreground">Review and approve expense claims from your team</p>
        </div>

        {approvals.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border/50 p-12 text-center">
            <p className="text-lg font-medium">No pending approvals</p>
            <p className="text-sm text-muted-foreground">All caught up! Check back later for new submissions.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {approvals.map((approval) => (
              <ApprovalCard key={approval.id} approval={approval} currency={user.company.currency} />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
