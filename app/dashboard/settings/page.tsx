import { requireRole } from "@/lib/auth"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { ApprovalRules } from "@/components/admin/approval-rules"
import { getApprovalRules, getUsers } from "@/app/actions/admin"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default async function SettingsPage() {
  const user = await requireRole(["ADMIN"])
  const rules = await getApprovalRules()
  const users = await getUsers()
  const managers = users.filter((u) => u.role === "MANAGER" || u.role === "ADMIN")

  return (
    <DashboardLayout user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">Manage your company configuration</p>
        </div>

        <Tabs defaultValue="approval-rules" className="space-y-6">
          <TabsList>
            <TabsTrigger value="approval-rules">Approval Rules</TabsTrigger>
            <TabsTrigger value="company">Company Info</TabsTrigger>
          </TabsList>

          <TabsContent value="approval-rules" className="space-y-4">
            <ApprovalRules rules={rules} managers={managers} />
          </TabsContent>

          <TabsContent value="company" className="space-y-4">
            <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>Company Information</CardTitle>
                <CardDescription>Your organization details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm font-medium">Company Name</p>
                  <p className="text-sm text-muted-foreground">{user.company.name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Country</p>
                  <p className="text-sm text-muted-foreground">{user.company.country}</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Currency</p>
                  <p className="text-sm text-muted-foreground">{user.company.currency}</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
