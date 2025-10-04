"use client"

import { useState } from "react"
import { deleteExpense } from "@/app/actions/expenses"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MoreHorizontal, ExternalLink, Trash2, Download } from "lucide-react"
import { format } from "date-fns"
import { toast } from "sonner"
import type { Expense, ApprovalFlow } from "@prisma/client"
import { exportExpensesToCSV, type ExpenseCSVData } from "@/lib/csv-export"

interface ExpenseWithApprovals extends Expense {
  approvalFlows: (ApprovalFlow & {
    approver: {
      name: string
      email: string
    }
  })[]
}

interface ExpenseListProps {
  expenses: ExpenseWithApprovals[]
  currency: string
}

export function ExpenseList({ expenses, currency }: ExpenseListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null)

  async function handleDelete(expenseId: string) {
    setDeletingId(expenseId)
    const result = await deleteExpense(expenseId)

    if (result.error) {
      toast.error(result.error)
    } else {
      toast.success("Expense deleted")
    }
    setDeletingId(null)
  }

  function handleExportCSV() {
    const csvData: ExpenseCSVData[] = expenses.map((expense) => ({
      date: format(new Date(expense.date), "MMM dd, yyyy"),
      category: expense.category,
      description: expense.description,
      merchant: expense.merchantName || "-",
      amount: `${expense.amount.toFixed(2)} ${currency}`,
      originalAmount: expense.originalAmount ? expense.originalAmount.toFixed(2) : undefined,
      originalCurrency: expense.originalCurrency,
      status: expense.status.replace("_", " "),
    }))

    exportExpensesToCSV(csvData, currency)
    toast.success("Expenses exported to CSV")
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "bg-chart-2/20 text-chart-2 border-chart-2/30"
      case "REJECTED":
        return "bg-destructive/20 text-destructive border-destructive/30"
      case "IN_REVIEW":
        return "bg-chart-4/20 text-chart-4 border-chart-4/30"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  if (expenses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border/50 p-12 text-center">
        <p className="text-lg font-medium">No expenses yet</p>
        <p className="text-sm text-muted-foreground">Submit your first expense to get started</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={handleExportCSV} variant="outline" size="sm">
          <Download className="mr-2 h-4 w-4" />
          Export to CSV
        </Button>
      </div>

      <div className="rounded-lg border border-border/50 bg-card/50 backdrop-blur-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Date</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Merchant</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((expense) => (
              <TableRow key={expense.id}>
                <TableCell className="font-medium">{format(new Date(expense.date), "MMM dd, yyyy")}</TableCell>
                <TableCell>{expense.category}</TableCell>
                <TableCell className="max-w-[200px] truncate">{expense.description}</TableCell>
                <TableCell>{expense.merchantName || "-"}</TableCell>
                <TableCell className="text-right font-mono">
                  {expense.originalAmount && expense.originalCurrency ? (
                    <div className="flex flex-col items-end">
                      <span className="text-xs text-muted-foreground">
                        {expense.originalAmount.toFixed(2)} {expense.originalCurrency}
                      </span>
                      <span>
                        {expense.amount.toFixed(2)} {currency}
                      </span>
                    </div>
                  ) : (
                    <span>
                      {expense.amount.toFixed(2)} {currency}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={getStatusColor(expense.status)}>
                    {expense.status.replace("_", " ")}
                  </Badge>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {expense.receiptUrl && (
                        <DropdownMenuItem asChild>
                          <a href={expense.receiptUrl} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="mr-2 h-4 w-4" />
                            View Receipt
                          </a>
                        </DropdownMenuItem>
                      )}
                      {expense.status === "PENDING" && (
                        <DropdownMenuItem
                          onClick={() => handleDelete(expense.id)}
                          disabled={deletingId === expense.id}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
