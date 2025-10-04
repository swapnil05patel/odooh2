export interface Country {
  name: {
    common: string
    official: string
  }
  currencies: {
    [key: string]: {
      name: string
      symbol: string
    }
  }
}

export interface ExchangeRates {
  base: string
  date: string
  rates: {
    [key: string]: number
  }
}

export interface ExpenseFormData {
  amount: number
  originalAmount?: number
  originalCurrency?: string
  category: string
  description: string
  date: Date
  receiptUrl?: string
  merchantName?: string
}

export interface OCRResult {
  amount?: number
  date?: string
  description?: string
  merchantName?: string
}
