"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { useToast } from "@/hooks/use-toast"
import api from "@/lib/api"
import type { Agent } from "@/lib/types"
import { Loader2 } from "lucide-react"

const AVAILABLE_TOOLS = [
  { id: "web_search", label: "Web Search", description: "Search the web for information" },
  { id: "calculator", label: "Calculator", description: "Perform mathematical calculations" },
  { id: "file_reader", label: "File Reader", description: "Read and analyze files" },
  { id: "content_writer", label: "Content Writer", description: "Generate written content" },
  { id: "image_generator", label: "Image Generator", description: "Create images from text" },
  { id: "chat_interface", label: "Chat Interface", description: "Interactive conversation capability" },
  { id: "data_analyzer", label: "Data Analyzer", description: "Analyze and process data" },
  { id: "api_connector", label: "API Connector", description: "Connect to external APIs" },
]

interface AgentFormProps {
  agent?: Agent
  mode: "create" | "edit"
}

export function AgentForm({ agent, mode }: AgentFormProps) {
  const [name, setName] = useState(agent?.name || "")
  const [role, setRole] = useState(agent?.role || "")
  const [goal, setGoal] = useState(agent?.goal || "")
  const [backstory, setBackstory] = useState(agent?.backstory || "")
  const [selectedTools, setSelectedTools] = useState<string[]>(agent?.tools || [])
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  const handleToolToggle = (toolId: string) => {
    setSelectedTools((prev) => (prev.includes(toolId) ? prev.filter((t) => t !== toolId) : [...prev, toolId]))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (selectedTools.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one tool",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      const payload = {
        name,
        role,
        goal,
        backstory,
        tools: selectedTools,
      }

      if (mode === "create") {
        const { data } = await api.post<{ agent: Agent }>("/api/agents/", payload)
        toast({
          title: "Success",
          description: "Agent created successfully",
        })
        router.push(`/dashboard/agents/${data.agent.id}`)
      } else {
        const { data } = await api.put<{ agent: Agent }>(`/api/agents/${agent!.id}`, payload)
        toast({
          title: "Success",
          description: "Agent updated successfully",
        })
        router.push(`/dashboard/agents/${data.agent.id}`)
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || `Failed to ${mode} agent`,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
          <CardDescription>Define the core identity of your agent</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Agent Name *</Label>
            <Input
              id="name"
              placeholder="e.g., Research Assistant"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="role">Role *</Label>
            <Input
              id="role"
              placeholder="e.g., Senior Researcher"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Configuration</CardTitle>
          <CardDescription>Define what your agent does and its background</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="goal">Goal *</Label>
            <Textarea
              id="goal"
              placeholder="Describe what the agent should accomplish..."
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              rows={3}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="backstory">Backstory *</Label>
            <Textarea
              id="backstory"
              placeholder="Provide context about the agent's expertise and experience..."
              value={backstory}
              onChange={(e) => setBackstory(e.target.value)}
              rows={4}
              required
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tools Selection</CardTitle>
          <CardDescription>Choose the capabilities your agent will have access to</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            {AVAILABLE_TOOLS.map((tool) => (
              <div key={tool.id} className="flex items-start space-x-3 p-3 rounded-lg border border-border">
                <Checkbox
                  id={tool.id}
                  checked={selectedTools.includes(tool.id)}
                  onCheckedChange={() => handleToolToggle(tool.id)}
                />
                <div className="flex-1">
                  <label htmlFor={tool.id} className="text-sm font-medium cursor-pointer">
                    {tool.label}
                  </label>
                  <p className="text-xs text-muted-foreground mt-1">{tool.description}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700" disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {mode === "create" ? "Create Agent" : "Update Agent"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
