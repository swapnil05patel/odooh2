import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"
import { ParticlesBackground } from "@/components/ui/particles-background"
import { Suspense } from "react"

export const metadata: Metadata = {
  title: "ExpenseFlow - Smart Expense Management",
  description: "Professional expense management system with multi-currency support and intelligent approval workflows",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable} antialiased`}>
        <ParticlesBackground />
        <Suspense fallback={null}>
          <div className="relative z-10">{children}</div>
        </Suspense>
        <Analytics />
      </body>
    </html>
  )
}
