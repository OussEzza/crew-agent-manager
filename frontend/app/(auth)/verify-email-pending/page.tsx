"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AuthLayout } from "@/components/auth-layout"
import { useToast } from "@/hooks/use-toast"
import api from "@/lib/api"
import { Mail, Loader2 } from "lucide-react"

export default function VerifyEmailPendingPage() {
  const [isResending, setIsResending] = useState(false)
  const { toast } = useToast()

  const handleResend = async () => {
    const email = prompt("Enter your email address:")
    if (!email) return

    setIsResending(true)
    try {
      await api.post("/api/auth/resend-verification", { email })
      toast({
        title: "Email sent",
        description: "If the email exists, a verification link has been sent",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to resend verification email",
        variant: "destructive",
      })
    } finally {
      setIsResending(false)
    }
  }

  return (
    <AuthLayout>
      <Card>
        <CardHeader>
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-indigo-600/10 rounded-full flex items-center justify-center">
              <Mail className="w-8 h-8 text-indigo-600" />
            </div>
          </div>
          <CardTitle className="text-2xl text-center">Check your email</CardTitle>
          <CardDescription className="text-center">
            We've sent you a verification link. Please check your email and click the link to verify your account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={handleResend} variant="outline" className="w-full bg-transparent" disabled={isResending}>
            {isResending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {"Didn't receive email? Resend"}
          </Button>
          <div className="text-center">
            <Link href="/login" className="text-sm text-indigo-600 hover:text-indigo-500">
              Back to login
            </Link>
          </div>
        </CardContent>
      </Card>
    </AuthLayout>
  )
}
