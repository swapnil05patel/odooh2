import { requireRole } from "@/lib/auth"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { UserManagement } from "@/components/admin/user-management"
import { getUsers } from "@/app/actions/admin"

export default async function UsersPage() {
  const user = await requireRole(["ADMIN"])
  const users = await getUsers()
  const managers = users.filter((u) => u.role === "MANAGER" || u.role === "ADMIN")

  return (
    <DashboardLayout user={user}>
      <UserManagement users={users} managers={managers} />
    </DashboardLayout>
  )
}
