import { AlertCircle, XCircle } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

interface ErrorMessageProps {
  title?: string
  message: string
  variant?: "default" | "destructive"
}

export function ErrorMessage({ title = "Error", message, variant = "destructive" }: ErrorMessageProps) {
  return (
    <Alert variant={variant} className="border-destructive/50 bg-destructive/10">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

export function ErrorCard({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center rounded-lg border border-destructive/50 bg-destructive/10 p-8">
      <div className="flex flex-col items-center gap-4 text-center">
        <XCircle className="h-12 w-12 text-destructive" />
        <div>
          <h3 className="text-lg font-semibold text-destructive">Something went wrong</h3>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
      </div>
    </div>
  )
}
