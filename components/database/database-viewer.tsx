"use client"

import { useState, useEffect } from "react"
import { getAllTableData, getDatabaseStats, exportDatabase, clearTable } from "@/app/actions/database"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Download, Database, Trash2, RefreshCw } from "lucide-react"
import { motion } from "framer-motion"

const tables = [
  { value: "users", label: "Users" },
  { value: "companies", label: "Companies" },
  { value: "expenses", label: "Expenses" },
  { value: "clients", label: "Clients" },
  { value: "approvalRules", label: "Approval Rules" },
  { value: "approvalFlows", label: "Approval Flows" },
  { value: "auditLogs", label: "Audit Logs" },
]

export function DatabaseViewer() {
  const [selectedTable, setSelectedTable] = useState("users")
  const [tableData, setTableData] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadStats()
    loadTableData(selectedTable)
  }, [selectedTable])

  async function loadStats() {
    const data = await getDatabaseStats()
    setStats(data)
  }

  async function loadTableData(tableName: string) {
    setLoading(true)
    const data = await getAllTableData(tableName)
    setTableData(data)
    setLoading(false)
  }

  async function handleExport() {
    const data = await exportDatabase()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `database-export-${new Date().toISOString()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleClearTable() {
    if (!confirm(`Are you sure you want to clear all data from ${selectedTable}? This cannot be undone.`)) {
      return
    }
    await clearTable(selectedTable)
    await loadTableData(selectedTable)
    await loadStats()
  }

  async function handleRefresh() {
    await loadTableData(selectedTable)
    await loadStats()
  }

  const columns = tableData.length > 0 ? Object.keys(tableData[0]) : []

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        {stats &&
          Object.entries(stats).map(([key, value]) => (
            <motion.div
              key={key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
                <CardHeader className="pb-2">
                  <CardDescription className="capitalize">{key.replace(/([A-Z])/g, " $1").trim()}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">{value as number}</div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
      </div>

      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Database Explorer
              </CardTitle>
              <CardDescription>View and manage database tables</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleRefresh}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" />
                Export All
              </Button>
              {selectedTable !== "users" && selectedTable !== "companies" && (
                <Button variant="destructive" size="sm" onClick={handleClearTable}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Clear Table
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Select value={selectedTable} onValueChange={setSelectedTable}>
              <SelectTrigger className="w-[200px] bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {tables.map((table) => (
                  <SelectItem key={table.value} value={table.value}>
                    {table.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Badge variant="secondary">{tableData.length} records</Badge>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : tableData.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">No data in this table</div>
          ) : (
            <div className="overflow-x-auto rounded-md border border-border/50">
              <Table>
                <TableHeader>
                  <TableRow>
                    {columns.map((column) => (
                      <TableHead key={column} className="capitalize">
                        {column.replace(/([A-Z])/g, " $1").trim()}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tableData.map((row, index) => (
                    <TableRow key={index}>
                      {columns.map((column) => (
                        <TableCell key={column} className="max-w-xs truncate">
                          {typeof row[column] === "object" && row[column] !== null
                            ? JSON.stringify(row[column])
                            : String(row[column] ?? "")}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
