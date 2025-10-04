"use client"

import { useState, useEffect } from "react"
import { signIn } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { Shield, Users, Briefcase, Copy, Check } from "lucide-react"
import { motion } from "framer-motion"
import { seedDemoData } from "@/lib/seed-demo-data"

export function SignInForm() {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null)
  const [demoSeeded, setDemoSeeded] = useState(false)

  // Seed demo data on component mount
  useEffect(() => {
    if (!demoSeeded) {
      seedDemoData().then(() => setDemoSeeded(true))
    }
  }, [demoSeeded])

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setError(null)
    const result = await signIn(formData)
    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text)
    setCopiedEmail(type)
    setTimeout(() => setCopiedEmail(null), 2000)
  }

  const demoAccounts = [
    {
      icon: Shield,
      role: "Admin",
      email: "admin@demo.com",
      password: "demo123",
      description: "Full system access, user management, settings",
      color: "text-chart-1",
      bgColor: "bg-chart-1/10",
    },
    {
      icon: Users,
      role: "Manager",
      email: "manager@demo.com",
      password: "demo123",
      description: "Approve expenses, view analytics, manage clients",
      color: "text-chart-2",
      bgColor: "bg-chart-2/10",
    },
    {
      icon: Briefcase,
      role: "Employee",
      email: "employee@demo.com",
      password: "demo123",
      description: "Submit expenses, upload receipts, track status",
      color: "text-chart-3",
      bgColor: "bg-chart-3/10",
    },
  ]

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl">
      <Card className="w-full border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold tracking-tight">Sign in</CardTitle>
          <CardDescription className="text-muted-foreground">
            Enter your credentials to access your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="name@company.com"
                required
                className="bg-background"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                required
                className="bg-background"
              />
            </div>
            {error && <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm text-muted-foreground">
            {"Don't have an account? "}
            <Link href="/signup" className="text-primary hover:underline">
              Sign up
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card className="w-full border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="text-lg">Demo Accounts - Test Different Roles</CardTitle>
          <CardDescription>
            Click on any account below to copy credentials and test role-specific features
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {demoAccounts.map((account, index) => {
              const Icon = account.icon
              return (
                <motion.div
                  key={account.role}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className={`flex flex-col gap-3 p-4 rounded-lg border border-border/50 ${account.bgColor}`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className={`h-6 w-6 ${account.color}`} />
                    <h3 className="font-semibold">{account.role}</h3>
                  </div>
                  <p className="text-xs text-muted-foreground">{account.description}</p>

                  <div className="space-y-2 mt-2">
                    <div className="flex items-center gap-2">
                      <code className="flex-1 text-xs bg-background/50 px-2 py-1 rounded border border-border/30">
                        {account.email}
                      </code>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        onClick={() => copyToClipboard(account.email, account.role)}
                      >
                        {copiedEmail === account.role ? (
                          <Check className="h-3 w-3 text-green-500" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </Button>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Password: <code className="bg-background/50 px-1 py-0.5 rounded">{account.password}</code>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>

          <div className="mt-4 p-3 rounded-lg bg-muted/50 border border-border/30">
            <p className="text-xs text-muted-foreground">
              <strong>Note:</strong> These are demo accounts pre-loaded with sample data. Each role has different
              permissions and access to features. Try logging in with different accounts to see how the system works for
              each role.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
