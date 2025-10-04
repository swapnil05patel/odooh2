"use client"

import { useState } from "react"
import { approveExpense, rejectExpense } from "@/app/actions/approvals"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { CheckCircle, XCircle, ExternalLink, Calendar, User, Receipt } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"
import type { ApprovalFlow, Expense } from "@prisma/client"

interface ApprovalCardProps {
  approval: ApprovalFlow & {
    expense: Expense & {
      user: {
        name: string
        email: string
      }
    }
  }
  currency: string
}

export function ApprovalCard({ approval, currency }: ApprovalCardProps) {
  const [loading, setLoading] = useState(false)
  const [showRejectForm, setShowRejectForm] = useState(false)
  const [comments, setComments] = useState("")

  async function handleApprove() {
    setLoading(true)
    const result = await approveExpense(approval.id, comments || undefined)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("Expense approved")
    }
    setLoading(false)
  }

  async function handleReject() {
    if (!comments.trim()) {
      toast.error("Please provide a reason for rejection")
      return
    }

    setLoading(true)
    const result = await rejectExpense(approval.id, comments)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("Expense rejected")
      setShowRejectForm(false)
    }
    setLoading(false)
  }

  const { expense } = approval

  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-chart-1" />
              {expense.category}
            </CardTitle>
            <CardDescription className="flex items-center gap-2">
              <User className="h-3 w-3" />
              {expense.user.name} • {expense.user.email}
            </CardDescription>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">
              {expense.amount.toFixed(2)} {currency}
            </div>
            {expense.originalAmount && expense.originalCurrency && (
              <div className="text-sm text-muted-foreground">
                {expense.originalAmount.toFixed(2)} {expense.originalCurrency}
              </div>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            {format(new Date(expense.date), "MMMM dd, yyyy")}
          </div>
          {expense.merchantName && (
            <div className="text-sm">
              <span className="font-medium">Merchant:</span> {expense.merchantName}
            </div>
          )}
          <div className="text-sm">
            <span className="font-medium">Description:</span>
            <p className="mt-1 text-muted-foreground">{expense.description}</p>
          </div>
        </div>

        {expense.receiptUrl && (
          <>
            <Separator />
            <Button variant="outline" size="sm" asChild className="w-full bg-transparent">
              <a href={expense.receiptUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" />
                View Receipt
              </a>
            </Button>
          </>
        )}

        <Separator />

        {!showRejectForm ? (
          <div className="flex gap-2">
            <Button onClick={handleApprove} disabled={loading} className="flex-1 gap-2">
              <CheckCircle className="h-4 w-4" />
              Approve
            </Button>
            <Button
              onClick={() => setShowRejectForm(true)}
              disabled={loading}
              variant="destructive"
              className="flex-1 gap-2"
            >
              <XCircle className="h-4 w-4" />
              Reject
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="comments">Reason for Rejection</Label>
              <Textarea
                id="comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Please provide a reason..."
                rows={3}
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={() => setShowRejectForm(false)} variant="outline" className="flex-1" disabled={loading}>
                Cancel
              </Button>
              <Button onClick={handleReject} variant="destructive" className="flex-1" disabled={loading}>
                {loading ? "Rejecting..." : "Confirm Rejection"}
              </Button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="optional-comments">Optional Comments</Label>
          <Textarea
            id="optional-comments"
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder="Add any comments..."
            rows={2}
            disabled={showRejectForm}
          />
        </div>
      </CardContent>
    </Card>
  )
}
