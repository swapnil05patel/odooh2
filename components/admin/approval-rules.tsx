"use client"

import { useState } from "react"
import { createApprovalRule, deleteApprovalRule } from "@/app/actions/admin"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import type { ApprovalRule, User } from "@prisma/client"

interface ApprovalRulesProps {
  rules: ApprovalRule[]
  managers: Pick<User, "id" | "name">[]
}

export function ApprovalRules({ rules, managers }: ApprovalRulesProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [type, setType] = useState("SEQUENTIAL")
  const [selectedApprovers, setSelectedApprovers] = useState<string[]>([])

  async function handleCreateRule(formData: FormData) {
    if (selectedApprovers.length === 0) {
      toast.error("Please select at least one approver")
      return
    }

    setLoading(true)
    formData.append("type", type)
    formData.append("approverIds", selectedApprovers.join(","))

    const result = await createApprovalRule(formData)

    if (result.error) {
      toast.error(result.error)
      setLoading(false)
    } else {
      toast.success("Approval rule created")
      setOpen(false)
      setLoading(false)
      setType("SEQUENTIAL")
      setSelectedApprovers([])
    }
  }

  async function handleDeleteRule(ruleId: string) {
    if (!confirm("Are you sure you want to delete this rule?")) return

    const result = await deleteApprovalRule(ruleId)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("Rule deleted")
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Approval Rules</h2>
          <p className="text-sm text-muted-foreground">Configure expense approval workflows</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Add Rule
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Approval Rule</DialogTitle>
              <DialogDescription>Define who needs to approve expenses</DialogDescription>
            </DialogHeader>
            <form action={handleCreateRule} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Rule Name</Label>
                <Input id="name" name="name" placeholder="e.g., Manager Approval" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sequence">Sequence</Label>
                <Input id="sequence" name="sequence" type="number" min="1" defaultValue="1" required />
                <p className="text-xs text-muted-foreground">Lower numbers are processed first</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SEQUENTIAL">Sequential</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Approvers</Label>
                <div className="space-y-2">
                  {managers.map((manager) => (
                    <label key={manager.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedApprovers.includes(manager.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedApprovers([...selectedApprovers, manager.id])
                          } else {
                            setSelectedApprovers(selectedApprovers.filter((id) => id !== manager.id))
                          }
                        }}
                        className="h-4 w-4"
                      />
                      <span className="text-sm">{manager.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button type="submit" disabled={loading} className="flex-1">
                  {loading ? "Creating..." : "Create Rule"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {rules.length === 0 ? (
        <Card className="border-dashed border-border/50 bg-card/50 backdrop-blur-sm">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <p className="text-lg font-medium">No approval rules configured</p>
            <p className="text-sm text-muted-foreground">Create your first rule to set up approval workflows</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rules.map((rule) => (
            <Card key={rule.id} className="border-border/50 bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{rule.name}</CardTitle>
                    <CardDescription>Sequence: {rule.sequence}</CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteRule(rule.id)}
                    className="h-8 w-8 text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Badge variant="outline">{rule.type}</Badge>
                  <p className="text-sm text-muted-foreground">
                    {rule.approverIds?.split(",").length || 0} approver(s)
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
