"use client"

import Link from "next/link"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MoreVertical, Play, Edit, Trash2 } from "lucide-react"
import type { Agent } from "@/lib/types"

interface AgentCardProps {
  agent: Agent
  onDelete: (id: number) => void
  onRun: (agent: Agent) => void
}

export function AgentCard({ agent, onDelete, onRun }: AgentCardProps) {
  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <Link href={`/dashboard/agents/${agent.id}`}>
              <h3 className="font-semibold text-lg hover:text-indigo-600 transition-colors">{agent.name}</h3>
            </Link>
            <Badge variant={agent.is_deployed ? "default" : "secondary"} className="mt-2">
              {agent.is_deployed ? "Deployed" : "Not Deployed"}
            </Badge>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/agents/${agent.id}`}>View Details</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/agents/${agent.id}/edit`}>
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onRun(agent)}>
                <Play className="w-4 h-4 mr-2" />
                Run Agent
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onDelete(agent.id)} className="text-red-600 focus:text-red-600">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="pb-3">
        <div className="space-y-2">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Role</p>
            <p className="text-sm">{agent.role}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Goal</p>
            <p className="text-sm line-clamp-2">{agent.goal}</p>
          </div>
        </div>
      </CardContent>
      <CardFooter className="pt-3 border-t">
        <div className="flex flex-wrap gap-1">
          {agent.tools.slice(0, 3).map((tool) => (
            <Badge key={tool} variant="outline" className="text-xs">
              {tool}
            </Badge>
          ))}
          {agent.tools.length > 3 && (
            <Badge variant="outline" className="text-xs">
              +{agent.tools.length - 3}
            </Badge>
          )}
        </div>
      </CardFooter>
    </Card>
  )
}
