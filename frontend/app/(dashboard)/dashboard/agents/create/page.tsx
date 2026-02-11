import { AgentForm } from "@/components/agent-form"

export default function CreateAgentPage() {
  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Create Agent</h1>
        <p className="text-muted-foreground mt-1">Build a new AI agent with custom capabilities</p>
      </div>

      <AgentForm mode="create" />
    </div>
  )
}
