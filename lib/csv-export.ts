export interface ExpenseCSVData {
  date: string
  category: string
  description: string
  merchant: string
  amount: string
  originalAmount?: string
  originalCurrency?: string
  status: string
}

export function exportExpensesToCSV(expenses: ExpenseCSVData[], currency: string) {
  // Define CSV headers
  const headers = [
    "Date",
    "Category",
    "Description",
    "Merchant",
    "Amount",
    "Original Amount",
    "Original Currency",
    "Status",
  ]

  // Convert expenses to CSV rows
  const rows = expenses.map((expense) => [
    expense.date,
    expense.category,
    `"${expense.description.replace(/"/g, '""')}"`, // Escape quotes in description
    expense.merchant || "-",
    expense.amount,
    expense.originalAmount || "-",
    expense.originalCurrency || "-",
    expense.status,
  ])

  // Combine headers and rows
  const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n")

  // Create blob and download
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)

  link.setAttribute("href", url)
  link.setAttribute("download", `expenses_${new Date().toISOString().split("T")[0]}.csv`)
  link.style.visibility = "hidden"

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
