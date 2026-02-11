"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { AgentCard } from "@/components/agent-card"
import { EmptyState } from "@/components/empty-state"
import { useToast } from "@/hooks/use-toast"
import api from "@/lib/api"
import type { Agent } from "@/lib/types"
import { PlusCircle, Search, Loader2 } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([])
  const [filteredAgents, setFilteredAgents] = useState<Agent[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    fetchAgents()
  }, [])

  useEffect(() => {
    if (searchQuery) {
      const filtered = agents.filter(
        (agent) =>
          agent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          agent.role.toLowerCase().includes(searchQuery.toLowerCase()),
      )
      setFilteredAgents(filtered)
    } else {
      setFilteredAgents(agents)
    }
  }, [searchQuery, agents])

  const fetchAgents = async () => {
    try {
      const { data } = await api.get<{ agents: Agent[] }>("/api/agents/")
      setAgents(data.agents)
      setFilteredAgents(data.agents)
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to fetch agents",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return

    try {
      await api.delete(`/api/agents/${deleteId}`)
      toast({
        title: "Success",
        description: "Agent deleted successfully",
      })
      setAgents((prev) => prev.filter((a) => a.id !== deleteId))
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to delete agent",
        variant: "destructive",
      })
    } finally {
      setDeleteId(null)
    }
  }

  const handleRun = (agent: Agent) => {
    router.push(`/dashboard/agents/${agent.id}?tab=run`)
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">My Agents</h1>
          <p className="text-muted-foreground mt-1">Manage and monitor your AI agents</p>
        </div>
        <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={() => router.push("/dashboard/agents/create")}>
          <PlusCircle className="w-4 h-4 mr-2" />
          Create Agent
        </Button>
      </div>

      {agents.length > 0 && (
        <Card className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search agents by name or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </Card>
      )}

      {filteredAgents.length === 0 && !searchQuery ? (
        <Card>
          <EmptyState
            title="No agents yet"
            description="Create your first agent to start building with AI"
            actionLabel="Create Agent"
            actionHref="/dashboard/agents/create"
          />
        </Card>
      ) : filteredAgents.length === 0 ? (
        <Card>
          <EmptyState title="No results found" description="Try adjusting your search query" />
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredAgents.map((agent) => (
            <AgentCard key={agent.id} agent={agent} onDelete={(id) => setDeleteId(id)} onRun={handleRun} />
          ))}
        </div>
      )}

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the agent and all its execution history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
