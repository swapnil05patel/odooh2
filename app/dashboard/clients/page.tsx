import { requireRole } from "@/lib/auth"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { ClientForm } from "@/components/clients/client-form"
import { ClientList } from "@/components/clients/client-list"
import { getClients } from "@/app/actions/clients"
import { Plus } from "lucide-react"

export default async function ClientsPage() {
  const user = await requireRole(["ADMIN", "MANAGER"])
  const clients = await getClients()

  const canAddClient = user.role === "ADMIN" || user.role === "MANAGER"

  return (
    <DashboardLayout user={user}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Clients</h1>
            <p className="text-muted-foreground">Manage your client relationships</p>
          </div>
          {canAddClient && (
            <Dialog>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Add Client
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Client</DialogTitle>
                </DialogHeader>
                <ClientForm />
              </DialogContent>
            </Dialog>
          )}
        </div>

        {clients.length === 0 ? (
          <div className="flex min-h-[400px] items-center justify-center rounded-lg border border-dashed border-border/50">
            <div className="text-center">
              <h3 className="text-lg font-semibold">No clients yet</h3>
              <p className="text-sm text-muted-foreground">
                {canAddClient ? "Get started by adding your first client" : "No clients have been added yet"}
              </p>
            </div>
          </div>
        ) : (
          <ClientList clients={clients} />
        )}
      </div>
    </DashboardLayout>
  )
}
