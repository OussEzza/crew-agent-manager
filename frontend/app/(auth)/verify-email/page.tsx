"use client"

import { useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AuthLayout } from "@/components/auth-layout"
import api from "@/lib/api"
import { CheckCircle, XCircle, Loader2 } from "lucide-react"

export default function VerifyEmailPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading")
  const [message, setMessage] = useState("")

  useEffect(() => {
    const token = searchParams.get("token")

    if (!token) {
      setStatus("error")
      setMessage("Invalid verification link")
      return
    }

    const verifyEmail = async () => {
      try {
        const { data } = await api.post("/api/auth/verify-email", { token })
        setStatus("success")
        setMessage(data.message)
      } catch (error: any) {
        setStatus("error")
        setMessage(error.response?.data?.error || "Verification failed")
      }
    }

    verifyEmail()
  }, [searchParams])

  return (
    <AuthLayout>
      <Card>
        <CardHeader>
          <div className="flex justify-center mb-4">
            {status === "loading" && <Loader2 className="w-16 h-16 text-indigo-600 animate-spin" />}
            {status === "success" && (
              <div className="w-16 h-16 bg-green-600/10 rounded-full flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
            )}
            {status === "error" && (
              <div className="w-16 h-16 bg-red-600/10 rounded-full flex items-center justify-center">
                <XCircle className="w-8 h-8 text-red-600" />
              </div>
            )}
          </div>
          <CardTitle className="text-2xl text-center">
            {status === "loading" && "Verifying your email..."}
            {status === "success" && "Email verified!"}
            {status === "error" && "Verification failed"}
          </CardTitle>
          <CardDescription className="text-center">{message}</CardDescription>
        </CardHeader>
        {status !== "loading" && (
          <CardContent>
            <Link href="/login">
              <Button className="w-full bg-indigo-600 hover:bg-indigo-700">Continue to Login</Button>
            </Link>
          </CardContent>
        )}
      </Card>
    </AuthLayout>
  )
}
