"use client"

import { useState, useMemo } from "react"
import { Plus, Download, Trash2, FileDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { SearchInput } from "@/components/ui/search-input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { EmptyState } from "@/components/ui/empty-state"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { useToast } from "@/hooks/use-toast"
import { formatCurrency, formatDate, exportToCSV, exportToJSON, debounce } from "@/lib/utils"
import { bulkDeleteExpenses, getExpensesForExport } from "@/app/actions/expenses"
import { ExpenseDialog } from "@/components/expense-dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface Expense {
  id: string
  description: string
  amount: number
  category: string
  date: Date
  user: {
    name: string
    email: string
  }
  userId: string
}

interface ExpensesClientProps {
  initialExpenses: Expense[]
  categories: string[]
  userRole: string
  userId: string
}

export function ExpensesClient({ initialExpenses, categories, userRole, userId }: ExpensesClientProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const { toast } = useToast()

  const filteredExpenses = useMemo(() => {
    return initialExpenses.filter((expense) => {
      const matchesSearch =
        expense.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        expense.user.name.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory = categoryFilter === "all" || expense.category === categoryFilter
      return matchesSearch && matchesCategory
    })
  }, [initialExpenses, searchQuery, categoryFilter])

  const handleSearch = debounce((query: string) => {
    setSearchQuery(query)
  }, 300)

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(filteredExpenses.map((e) => e.id)))
    } else {
      setSelectedIds(new Set())
    }
  }

  const handleSelectOne = (id: string, checked: boolean) => {
    const newSelected = new Set(selectedIds)
    if (checked) {
      newSelected.add(id)
    } else {
      newSelected.delete(id)
    }
    setSelectedIds(newSelected)
  }

  const handleBulkDelete = async () => {
    setIsDeleting(true)
    const result = await bulkDeleteExpenses(Array.from(selectedIds))
    setIsDeleting(false)
    setIsDeleteDialogOpen(false)

    if (result.success) {
      toast({
        title: "Success",
        description: `Deleted ${result.count} expense(s)`,
      })
      setSelectedIds(new Set())
      window.location.reload()
    } else {
      toast({
        title: "Error",
        description: result.error,
        variant: "destructive",
      })
    }
  }

  const handleExport = async (format: "csv" | "json") => {
    setIsExporting(true)
    const result = await getExpensesForExport({
      category: categoryFilter !== "all" ? categoryFilter : undefined,
    })
    setIsExporting(false)

    if (result.success && result.data) {
      if (format === "csv") {
        exportToCSV(result.data, "expenses")
      } else {
        exportToJSON(result.data, "expenses")
      }
      toast({
        title: "Success",
        description: `Exported ${result.data.length} expense(s)`,
      })
    } else {
      toast({
        title: "Error",
        description: result.error || "Failed to export",
        variant: "destructive",
      })
    }
  }

  const totalAmount = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0)
  const allSelected = filteredExpenses.length > 0 && selectedIds.size === filteredExpenses.length

  return (
    <>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Expenses</h1>
          <p className="text-muted-foreground">Manage and track all expenses</p>
        </div>
        <ExpenseDialog>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Expense
          </Button>
        </ExpenseDialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>All Expenses</CardTitle>
              <CardDescription>
                {filteredExpenses.length} expense(s) • Total: {formatCurrency(totalAmount, "USD")}
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedIds.size > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setIsDeleteDialogOpen(true)}
                  disabled={isDeleting}
                >
                  {isDeleting ? <LoadingSpinner size="sm" className="mr-2" /> : <Trash2 className="mr-2 h-4 w-4" />}
                  Delete ({selectedIds.size})
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => handleExport("csv")} disabled={isExporting}>
                {isExporting ? <LoadingSpinner size="sm" className="mr-2" /> : <Download className="mr-2 h-4 w-4" />}
                Export CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleExport("json")} disabled={isExporting}>
                <FileDown className="mr-2 h-4 w-4" />
                Export JSON
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-col gap-4 md:flex-row">
            <div className="flex-1">
              <SearchInput placeholder="Search expenses..." onSearch={handleSearch} />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {filteredExpenses.length === 0 ? (
            <EmptyState
              icon={Download}
              title="No expenses found"
              description={
                searchQuery || categoryFilter !== "all"
                  ? "Try adjusting your filters"
                  : "Get started by adding your first expense"
              }
              action={
                searchQuery || categoryFilter !== "all"
                  ? undefined
                  : {
                      label: "Add Expense",
                      onClick: () => {},
                    }
              }
            />
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox checked={allSelected} onCheckedChange={handleSelectAll} aria-label="Select all" />
                    </TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Date</TableHead>
                    {userRole !== "EMPLOYEE" && <TableHead>User</TableHead>}
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredExpenses.map((expense) => (
                    <TableRow key={expense.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(expense.id)}
                          onCheckedChange={(checked) => handleSelectOne(expense.id, checked as boolean)}
                          aria-label={`Select ${expense.description}`}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{expense.description}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                          {expense.category}
                        </span>
                      </TableCell>
                      <TableCell>{formatCurrency(expense.amount, "USD")}</TableCell>
                      <TableCell>{formatDate(expense.date)}</TableCell>
                      {userRole !== "EMPLOYEE" && (
                        <TableCell className="text-sm text-muted-foreground">{expense.user.name}</TableCell>
                      )}
                      <TableCell>
                        <ExpenseDialog expense={expense}>
                          <Button variant="ghost" size="sm">
                            Edit
                          </Button>
                        </ExpenseDialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete {selectedIds.size} expense(s). This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? <LoadingSpinner size="sm" className="mr-2" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
