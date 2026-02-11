"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Activity, Bot, Zap, Clock, ArrowRight } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import api from "@/lib/api"
import type { Agent, Execution } from "@/lib/types"
import { formatDistanceToNow } from "date-fns"

interface DashboardStats {
  total_agents: number
  deployed_agents: number
  total_executions: number
  avg_execution_time: number
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    total_agents: 0,
    deployed_agents: 0,
    total_executions: 0,
    avg_execution_time: 0,
  })
  const [recentAgents, setRecentAgents] = useState<Agent[]>([])
  const [recentExecutions, setRecentExecutions] = useState<Execution[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      // Fetch all agents
      const { data: agentsData } = await api.get<{ agents: Agent[] }>("/api/agents/")
      const agents = agentsData.agents

      // Calculate stats
      const deployedCount = agents.filter((a) => a.is_deployed).length

      // Get recent agents (last 3)
      const sortedAgents = [...agents].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
      setRecentAgents(sortedAgents.slice(0, 3))

      // Try to fetch executions from all agents
      let allExecutions: Execution[] = []
      for (const agent of agents) {
        try {
          const { data: historyData } = await api.get<{ executions: Execution[] }>(
            `/api/agents/${agent.id}/history?limit=5&offset=0`,
          )
          allExecutions = [...allExecutions, ...historyData.executions]
        } catch (error) {
          // Silent fail for individual agent history
        }
      }

      // Sort executions by date and take last 5
      const sortedExecutions = allExecutions.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
      setRecentExecutions(sortedExecutions.slice(0, 5))

      // Calculate average execution time
      const avgTime =
        allExecutions.length > 0
          ? allExecutions.reduce((acc, exec) => acc + exec.execution_time, 0) / allExecutions.length
          : 0

      setStats({
        total_agents: agents.length,
        deployed_agents: deployedCount,
        total_executions: allExecutions.length,
        avg_execution_time: avgTime,
      })
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch dashboard data",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-balance">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Welcome back! Here's an overview of your agents.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Agents</CardTitle>
            <Bot className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_agents}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.total_agents === 0 ? "Create your first agent to get started" : "Active agents in your account"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Deployed Agents</CardTitle>
            <Activity className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.deployed_agents}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.deployed_agents === 0 ? "No agents deployed yet" : "Ready for production use"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Executions</CardTitle>
            <Zap className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_executions}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.total_executions === 0 ? "Execute an agent to see stats" : "Across all agents"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Avg Execution Time</CardTitle>
            <Clock className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avg_execution_time.toFixed(2)}s</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.total_executions === 0 ? "No executions yet" : "Average response time"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions and Recent Activity */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link
              href="/dashboard/agents/create"
              className="block p-4 rounded-lg border border-border hover:bg-accent transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600/10 rounded-lg flex items-center justify-center">
                  <Bot className="w-5 h-5 text-indigo-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium">Create New Agent</h3>
                  <p className="text-sm text-muted-foreground">Build your AI agent</p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </Link>
            <Link
              href="/dashboard/agents"
              className="block p-4 rounded-lg border border-border hover:bg-accent transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-600/10 rounded-lg flex items-center justify-center">
                  <Activity className="w-5 h-5 text-indigo-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium">View All Agents</h3>
                  <p className="text-sm text-muted-foreground">Manage your existing agents</p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Activity</CardTitle>
              {recentExecutions.length > 0 && (
                <Link href="/dashboard/history" className="text-sm text-indigo-600 hover:text-indigo-500">
                  View all
                </Link>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {recentExecutions.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
                No recent activity
              </div>
            ) : (
              <div className="space-y-3">
                {recentExecutions.map((execution) => (
                  <div key={execution.id} className="border-b border-border last:border-0 pb-3 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{execution.prompt}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(execution.created_at), { addSuffix: true })}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs shrink-0">
                        {execution.execution_time.toFixed(2)}s
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Agents */}
      {recentAgents.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recently Created Agents</CardTitle>
              <Link href="/dashboard/agents" className="text-sm text-indigo-600 hover:text-indigo-500">
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              {recentAgents.map((agent) => (
                <Link
                  key={agent.id}
                  href={`/dashboard/agents/${agent.id}`}
                  className="block p-4 rounded-lg border border-border hover:bg-accent transition-colors"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-medium">{agent.name}</h3>
                    <Badge variant={agent.is_deployed ? "default" : "secondary"} className="text-xs">
                      {agent.is_deployed ? "Deployed" : "Draft"}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">{agent.role}</p>
                  <div className="flex gap-1 mt-3">
                    {agent.tools.slice(0, 2).map((tool) => (
                      <Badge key={tool} variant="outline" className="text-xs">
                        {tool}
                      </Badge>
                    ))}
                    {agent.tools.length > 2 && (
                      <Badge variant="outline" className="text-xs">
                        +{agent.tools.length - 2}
                      </Badge>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
