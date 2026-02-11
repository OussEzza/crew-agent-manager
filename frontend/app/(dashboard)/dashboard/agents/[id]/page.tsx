"use client"

import { useEffect, useState } from "react"
import { useParams, useSearchParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import api from "@/lib/api"
import type { Agent, Execution } from "@/lib/types"
import {
  Loader2,
  Edit,
  Trash2,
  Play,
  Copy,
  CheckCircle,
  XCircle,
  Download,
  Rocket,
  Rocket as RocketOff,
} from "lucide-react"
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
import { formatDistanceToNow } from "date-fns"

export default function AgentDetailPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const [agent, setAgent] = useState<Agent | null>(null)
  const [executions, setExecutions] = useState<Execution[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [isDeploying, setIsDeploying] = useState(false)
  const [prompt, setPrompt] = useState("")
  const [isRunning, setIsRunning] = useState(false)
  const [executionResult, setExecutionResult] = useState<Execution | null>(null)
  const [copiedKey, setCopiedKey] = useState(false)
  const { toast } = useToast()

  const defaultTab = searchParams.get("tab") || "overview"

  useEffect(() => {
    fetchAgent()
    fetchExecutions()
  }, [params.id])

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

  const fetchExecutions = async () => {
    try {
      const { data } = await api.get<{ executions: Execution[] }>(`/api/agents/${params.id}/history?limit=10&offset=0`)
      setExecutions(data.executions)
    } catch (error: any) {
      // Silent fail for executions
      console.error(error)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await api.delete(`/api/agents/${params.id}`)
      toast({
        title: "Success",
        description: "Agent deleted successfully",
      })
      router.push("/dashboard/agents")
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to delete agent",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
      setShowDeleteDialog(false)
    }
  }

  const handleDeploy = async () => {
    setIsDeploying(true)
    try {
      const { data } = await api.post<{ agent: Agent }>(`/api/agents/${params.id}/deploy`)
      setAgent(data.agent)
      toast({
        title: "Success",
        description: agent?.is_deployed ? "Agent undeployed successfully" : "Agent deployed successfully",
      })
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to deploy agent",
        variant: "destructive",
      })
    } finally {
      setIsDeploying(false)
    }
  }

  const handleRun = async () => {
    if (!prompt.trim()) {
      toast({
        title: "Error",
        description: "Please enter a prompt",
        variant: "destructive",
      })
      return
    }

    setIsRunning(true)
    setExecutionResult(null)

    try {
      const { data } = await api.post<{ execution: Execution }>(`/api/agents/${params.id}/run`, { prompt })
      setExecutionResult(data.execution)
      setPrompt("")
      toast({
        title: "Success",
        description: "Agent executed successfully",
      })
      fetchExecutions()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to run agent",
        variant: "destructive",
      })
    } finally {
      setIsRunning(false)
    }
  }

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    if (label === "API Key") {
      setCopiedKey(true)
      setTimeout(() => setCopiedKey(false), 2000)
    } else {
      toast({
        title: "Copied",
        description: `${label} copied to clipboard`,
      })
    }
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

  if (!agent) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <XCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Agent not found</h3>
              <p className="text-sm text-muted-foreground">The agent you're looking for doesn't exist.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">{agent.name}</h1>
            <Badge variant={agent.is_deployed ? "default" : "secondary"}>
              {agent.is_deployed ? "Deployed" : "Not Deployed"}
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">{agent.role}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push(`/dashboard/agents/${agent.id}/edit`)}>
            <Edit className="w-4 h-4 mr-2" />
            Edit
          </Button>
          <Button
            variant="outline"
            onClick={handleDeploy}
            disabled={isDeploying}
            className={agent.is_deployed ? "text-orange-600" : "text-green-600"}
          >
            {isDeploying ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : agent.is_deployed ? (
              <RocketOff className="w-4 h-4 mr-2" />
            ) : (
              <Rocket className="w-4 h-4 mr-2" />
            )}
            {agent.is_deployed ? "Undeploy" : "Deploy"}
          </Button>
          <Button variant="outline" className="text-red-600 bg-transparent" onClick={() => setShowDeleteDialog(true)}>
            <Trash2 className="w-4 h-4 mr-2" />
            Delete
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue={defaultTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="run">Run Agent</TabsTrigger>
          <TabsTrigger value="history">Execution History</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Agent Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Name</p>
                  <p className="text-sm mt-1">{agent.name}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Role</p>
                  <p className="text-sm mt-1">{agent.role}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Deployment Status</p>
                  <div className="mt-1">
                    <Badge variant={agent.is_deployed ? "default" : "secondary"}>
                      {agent.is_deployed ? "Deployed" : "Not Deployed"}
                    </Badge>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Created</p>
                  <p className="text-sm mt-1">{new Date(agent.created_at).toLocaleDateString()}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Configuration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Goal</p>
                  <p className="text-sm mt-1">{agent.goal}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Backstory</p>
                  <p className="text-sm mt-1 line-clamp-4">{agent.backstory}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Tools</CardTitle>
              <CardDescription>Capabilities available to this agent</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {agent.tools.map((tool) => (
                  <Badge key={tool} variant="outline">
                    {tool}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {agent.is_deployed && agent.api_key && (
            <Card>
              <CardHeader>
                <CardTitle>API Access</CardTitle>
                <CardDescription>Use this API key to access your deployed agent</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <code className="flex-1 p-3 bg-muted rounded-md text-sm font-mono">{agent.api_key}</code>
                  <Button variant="outline" size="icon" onClick={() => copyToClipboard(agent.api_key!, "API Key")}>
                    {copiedKey ? <CheckCircle className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Run Agent Tab */}
        <TabsContent value="run" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Run Agent</CardTitle>
              <CardDescription>Execute your agent with a custom prompt</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="Enter your prompt here... e.g., Research the latest AI trends in 2024"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={6}
                className="font-mono text-sm"
              />
              <Button onClick={handleRun} disabled={isRunning} className="bg-indigo-600 hover:bg-indigo-700">
                {isRunning ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Running...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Run Agent
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {executionResult && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Execution Result</CardTitle>
                    <CardDescription>Completed in {executionResult.execution_time.toFixed(3)}s</CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(executionResult.result, "Result")}
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => downloadResult(executionResult)}>
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="bg-muted p-4 rounded-lg">
                  <pre className="text-sm whitespace-pre-wrap font-mono">{executionResult.result}</pre>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Execution History Tab */}
        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Execution History</CardTitle>
              <CardDescription>Past runs and their results</CardDescription>
            </CardHeader>
            <CardContent>
              {executions.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-sm text-muted-foreground">No execution history yet</p>
                  <p className="text-sm text-muted-foreground mt-1">Run your agent to see results here</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {executions.map((execution) => (
                    <div key={execution.id} className="border border-border rounded-lg p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium">Prompt:</p>
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{execution.prompt}</p>
                        </div>
                        <Badge variant="outline" className="ml-4">
                          {execution.execution_time.toFixed(3)}s
                        </Badge>
                      </div>
                      <div>
                        <p className="text-sm font-medium">Result:</p>
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-3">{execution.result}</p>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{formatDistanceToNow(new Date(execution.created_at), { addSuffix: true })}</span>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm" onClick={() => copyToClipboard(execution.result, "Result")}>
                            <Copy className="w-3 h-3 mr-1" />
                            Copy
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => downloadResult(execution)}>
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
        </TabsContent>
      </Tabs>

      {/* Delete Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the agent "{agent.name}" and all its execution
              history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isDeleting} className="bg-red-600 hover:bg-red-700">
              {isDeleting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Delete Agent
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
