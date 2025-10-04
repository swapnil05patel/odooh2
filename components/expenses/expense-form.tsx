"use client"

import type React from "react"

import { useState } from "react"
import { createExpense } from "@/app/actions/expenses"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Scan, X } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { processReceiptImage } from "@/lib/ocr"
import { motion, AnimatePresence } from "framer-motion"
import { Progress } from "@/components/ui/progress"

const EXPENSE_CATEGORIES = [
  "Travel",
  "Meals",
  "Accommodation",
  "Office Supplies",
  "Software",
  "Equipment",
  "Marketing",
  "Training",
  "Other",
]

const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF", "CNY", "INR"]

interface ExpenseFormProps {
  companyCurrency: string
}

export function ExpenseForm({ companyCurrency }: ExpenseFormProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [date, setDate] = useState<Date>(new Date())
  const [category, setCategory] = useState("")
  const [currency, setCurrency] = useState(companyCurrency)
  const [ocrProcessing, setOcrProcessing] = useState(false)
  const [ocrProgress, setOcrProgress] = useState(0)
  const [receiptImage, setReceiptImage] = useState<string | null>(null)
  const [amount, setAmount] = useState("")
  const [merchantName, setMerchantName] = useState("")
  const [description, setDescription] = useState("")

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file")
      return
    }

    // Create preview
    const reader = new FileReader()
    reader.onload = (e) => {
      setReceiptImage(e.target?.result as string)
    }
    reader.readAsDataURL(file)

    // Process with OCR
    setOcrProcessing(true)
    setOcrProgress(0)

    try {
      const extractedData = await processReceiptImage(file, (progress) => {
        setOcrProgress(progress)
      })

      console.log("[v0] Extracted data:", extractedData)

      // Auto-fill form fields
      if (extractedData.amount) {
        setAmount(extractedData.amount.toString())
        toast.success("Amount detected!")
      }
      if (extractedData.date) {
        setDate(extractedData.date)
        toast.success("Date detected!")
      }
      if (extractedData.merchantName) {
        setMerchantName(extractedData.merchantName)
        toast.success("Merchant name detected!")
      }
      if (extractedData.category) {
        setCategory(extractedData.category)
        toast.success("Category detected!")
      }
      if (extractedData.description) {
        setDescription(extractedData.description)
      }

      toast.success("Receipt scanned successfully!")
    } catch (error) {
      console.error("[v0] OCR error:", error)
      toast.error("Failed to process receipt. Please fill in manually.")
    } finally {
      setOcrProcessing(false)
      setOcrProgress(0)
    }
  }

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    formData.append("date", date.toISOString())
    formData.append("category", category)
    formData.append("originalCurrency", currency)

    const result = await createExpense(formData)

    if (result.error) {
      toast.error(result.error)
      setLoading(false)
    } else {
      toast.success("Expense submitted successfully")
      setOpen(false)
      setLoading(false)
      setDate(new Date())
      setCategory("")
      setCurrency(companyCurrency)
      setReceiptImage(null)
      setAmount("")
      setMerchantName("")
      setDescription("")
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Submit Expense</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Submit New Expense</DialogTitle>
          <DialogDescription>Scan a receipt or fill in the details manually</DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-2 rounded-lg border border-dashed border-primary/50 bg-primary/5 p-4"
          >
            <Label className="flex items-center gap-2">
              <Scan className="h-4 w-4" />
              Scan Receipt (OCR)
            </Label>
            <div className="flex gap-2">
              <Input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={ocrProcessing}
                className="flex-1"
              />
              {receiptImage && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setReceiptImage(null)}
                  disabled={ocrProcessing}
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            <AnimatePresence>
              {ocrProcessing && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-2"
                >
                  <p className="text-sm text-muted-foreground">Processing receipt... {ocrProgress}%</p>
                  <Progress value={ocrProgress} className="h-2" />
                </motion.div>
              )}
            </AnimatePresence>
            {receiptImage && !ocrProcessing && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mt-2">
                <img
                  src={receiptImage || "/placeholder.svg"}
                  alt="Receipt preview"
                  className="h-32 w-auto rounded-md border object-contain"
                />
              </motion.div>
            )}
            <p className="text-xs text-muted-foreground">
              Upload a receipt image and we'll automatically extract the details
            </p>
          </motion.div>

          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <div className="flex gap-2">
              <Input
                id="amount"
                name="amount"
                type="number"
                step="0.01"
                placeholder="0.00"
                required
                className="flex-1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((curr) => (
                    <SelectItem key={curr} value={curr}>
                      {curr}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {currency !== companyCurrency && (
              <p className="text-xs text-muted-foreground">Will be converted to {companyCurrency}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select value={category} onValueChange={setCategory} required>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, "PPP") : <span>Pick a date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label htmlFor="merchantName">Merchant Name (Optional)</Label>
            <Input
              id="merchantName"
              name="merchantName"
              type="text"
              placeholder="e.g., Starbucks"
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              placeholder="Describe the expense..."
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="receiptUrl">Receipt URL (Optional)</Label>
            <Input id="receiptUrl" name="receiptUrl" type="url" placeholder="https://example.com/receipt.pdf" />
            <p className="text-xs text-muted-foreground">
              Upload your receipt to a file hosting service and paste the URL here
            </p>
          </div>

          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !category || ocrProcessing} className="flex-1">
              {loading ? "Submitting..." : "Submit Expense"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
