"use client"

import Tesseract from "tesseract.js"

export interface ExtractedReceiptData {
  amount?: number
  date?: Date
  merchantName?: string
  description?: string
  category?: string
}

export async function processReceiptImage(
  imageFile: File,
  onProgress?: (progress: number) => void,
): Promise<ExtractedReceiptData> {
  try {
    // Process image with Tesseract
    const result = await Tesseract.recognize(imageFile, "eng", {
      logger: (m) => {
        if (m.status === "recognizing text" && onProgress) {
          onProgress(Math.round(m.progress * 100))
        }
      },
    })

    const text = result.data.text
    console.log("[v0] OCR extracted text:", text)

    // Parse the extracted text
    return parseReceiptText(text)
  } catch (error) {
    console.error("[v0] OCR processing error:", error)
    throw new Error("Failed to process receipt image")
  }
}

function parseReceiptText(text: string): ExtractedReceiptData {
  const data: ExtractedReceiptData = {}

  // Extract amount (look for currency symbols and numbers)
  const amountPatterns = [
    /(?:total|amount|sum|subtotal)[:\s]*[$€£¥₹]?\s*(\d+[.,]\d{2})/i,
    /[$€£¥₹]\s*(\d+[.,]\d{2})/g,
    /(\d+[.,]\d{2})\s*(?:total|amount)/i,
  ]

  for (const pattern of amountPatterns) {
    const match = text.match(pattern)
    if (match) {
      const amountStr = match[1] || match[0]
      const cleanAmount = amountStr.replace(/[^0-9.,]/g, "").replace(",", ".")
      data.amount = Number.parseFloat(cleanAmount)
      if (!Number.isNaN(data.amount)) break
    }
  }

  // Extract date
  const datePatterns = [
    /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/,
    /(\d{4}[-/]\d{1,2}[-/]\d{1,2})/,
    /(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{2,4})/i,
  ]

  for (const pattern of datePatterns) {
    const match = text.match(pattern)
    if (match) {
      const parsedDate = new Date(match[1])
      if (!Number.isNaN(parsedDate.getTime())) {
        data.date = parsedDate
        break
      }
    }
  }

  // Extract merchant name (usually at the top of receipt)
  const lines = text.split("\n").filter((line) => line.trim().length > 0)
  if (lines.length > 0) {
    // Take first non-empty line as potential merchant name
    const firstLine = lines[0].trim()
    if (firstLine.length > 2 && firstLine.length < 50) {
      data.merchantName = firstLine
    }
  }

  // Detect category based on keywords
  const categoryKeywords = {
    Travel: ["taxi", "uber", "lyft", "flight", "airline", "hotel", "parking", "gas", "fuel"],
    Meals: ["restaurant", "cafe", "coffee", "food", "dining", "lunch", "dinner", "breakfast"],
    Accommodation: ["hotel", "motel", "inn", "resort", "lodging"],
    "Office Supplies": ["office", "supplies", "stationery", "paper", "pen"],
    Software: ["software", "subscription", "saas", "license"],
    Equipment: ["equipment", "hardware", "computer", "laptop", "monitor"],
  }

  const lowerText = text.toLowerCase()
  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some((keyword) => lowerText.includes(keyword))) {
      data.category = category
      break
    }
  }

  // Generate description from merchant and amount
  if (data.merchantName && data.amount) {
    data.description = `Receipt from ${data.merchantName} - ${data.amount}`
  }

  return data
}
