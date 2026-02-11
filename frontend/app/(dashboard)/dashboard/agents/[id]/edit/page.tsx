"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { AgentForm } from "@/components/agent-form"
import { useToast } from "@/hooks/use-toast"
import api from "@/lib/api"
import type { Agent } from "@/lib/types"
import { Loader2 } from "lucide-react"

export default function EditAgentPage() {
  const params = useParams()
  const [agent, setAgent] = useState<Agent | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    const fetchAgent = async () => {
      try {
        const { data } = await api.get<{ agent: Agent }>(`/api/agents/${params.id}`)
        setAgent(data.agent)
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.response?.data?.error || "Failed to fetch agent",
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    fetchAgent()
  }, [params.id, toast])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    )
  }

  if (!agent) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground">Agent not found</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Edit Agent</h1>
        <p className="text-muted-foreground mt-1">Update your agent's configuration</p>
      </div>

      <AgentForm agent={agent} mode="edit" />
    </div>
  )
}
