import type { Country, ExchangeRates } from "./types"

export async function fetchCountries(): Promise<Country[]> {
  try {
    const response = await fetch("https://restcountries.com/v3.1/all?fields=name,currencies")
    if (!response.ok) {
      console.error("Failed to fetch countries:", response.status, response.statusText)
      return []
    }
    return response.json()
  } catch (error) {
    console.error("Error fetching countries:", error)
    return []
  }
}

export async function fetchExchangeRates(baseCurrency: string): Promise<ExchangeRates> {
  const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${baseCurrency}`)
  if (!response.ok) throw new Error("Failed to fetch exchange rates")
  return response.json()
}

export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: ExchangeRates,
): number {
  if (fromCurrency === toCurrency) return amount

  // Convert to base currency first, then to target currency
  const baseAmount = amount / rates.rates[fromCurrency]
  return baseAmount * rates.rates[toCurrency]
}
