"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import api from "@/lib/api"
import type { Agent, Execution } from "@/lib/types"
import { Loader2, Copy, Download } from "lucide-react"
import { formatDistanceToNow } from "date-fns"

interface ExecutionWithAgent extends Execution {
  agent?: Agent
}

export default function HistoryPage() {
  const [executions, setExecutions] = useState<ExecutionWithAgent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    fetchAllExecutions()
  }, [])

  const fetchAllExecutions = async () => {
    try {
      // First fetch all agents
      const { data: agentsData } = await api.get<{ agents: Agent[] }>("/api/agents/")
      const agents = agentsData.agents

      // Create a map of agent IDs to agents
      const agentMap = new Map(agents.map((agent) => [agent.id, agent]))

      // Fetch executions from all agents
      let allExecutions: ExecutionWithAgent[] = []
      for (const agent of agents) {
        try {
          const { data: historyData } = await api.get<{ executions: Execution[] }>(
            `/api/agents/${agent.id}/history?limit=50&offset=0`,
          )
          const executionsWithAgent = historyData.executions.map((exec) => ({
            ...exec,
            agent: agentMap.get(exec.agent_id),
          }))
          allExecutions = [...allExecutions, ...executionsWithAgent]
        } catch (error) {
          // Silent fail for individual agent history
        }
      }

      // Sort by date, most recent first
      allExecutions.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

      setExecutions(allExecutions)
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch execution history",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast({
      title: "Copied",
      description: "Result copied to clipboard",
    })
  }

  const downloadResult = (execution: Execution) => {
    const blob = new Blob([execution.result], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `execution-${execution.id}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Execution History</h1>
        <p className="text-muted-foreground mt-1">View all your agent executions</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Executions</CardTitle>
          <CardDescription>A history of all your agent runs across all agents</CardDescription>
        </CardHeader>
        <CardContent>
          {executions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm text-muted-foreground">No execution history yet</p>
              <p className="text-sm text-muted-foreground mt-1">Run an agent to see your execution history</p>
            </div>
          ) : (
            <div className="space-y-4">
              {executions.map((execution) => (
                <div key={execution.id} className="border border-border rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      {execution.agent && (
                        <Link
                          href={`/dashboard/agents/${execution.agent.id}`}
                          className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
                        >
                          {execution.agent.name}
                        </Link>
                      )}
                      <p className="text-sm font-medium mt-1">Prompt:</p>
                      <p className="text-sm text-muted-foreground mt-1">{execution.prompt}</p>
                    </div>
                    <Badge variant="outline" className="ml-4 shrink-0">
                      {execution.execution_time.toFixed(3)}s
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Result:</p>
                    <div className="bg-muted p-3 rounded-md mt-1">
                      <p className="text-sm text-muted-foreground line-clamp-3">{execution.result}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                    <span>{formatDistanceToNow(new Date(execution.created_at), { addSuffix: true })}</span>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8"
                        onClick={() => copyToClipboard(execution.result)}
                      >
                        <Copy className="w-3 h-3 mr-1" />
                        Copy
                      </Button>
                      <Button variant="ghost" size="sm" className="h-8" onClick={() => downloadResult(execution)}>
                        <Download className="w-3 h-3 mr-1" />
                        Download
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
