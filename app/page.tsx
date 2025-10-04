import { Button } from "@/components/ui/button"
import { getSession } from "@/lib/auth"
import Link from "next/link"
import { redirect } from "next/navigation"

export default async function HomePage() {
  const user = await getSession()
  if (user) {
    redirect("/dashboard")
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-background via-background to-chart-1/10 p-4">
      <div className="max-w-3xl space-y-8 text-center">
        <h1 className="text-balance text-5xl font-bold tracking-tight sm:text-6xl">
          Expense Management
          <span className="block text-chart-1">Made Simple</span>
        </h1>
        <p className="text-pretty text-lg text-muted-foreground sm:text-xl">
          Streamline your company's expense tracking with powerful approval workflows, real-time currency conversion,
          and intelligent OCR receipt scanning.
        </p>
        <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
          <Button asChild size="lg" className="text-base">
            <Link href="/signup">Get Started</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="text-base bg-transparent">
            <Link href="/signin">Sign In</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
