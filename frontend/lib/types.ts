export interface User {
  id: number
  email: string
  is_verified: boolean
  created_at: string
}

export interface LoginResponse {
  message: string
  access_token: string
  user: User
}

export interface RegisterResponse {
  message: string
  user: User
  verification_required: boolean
}

export interface Agent {
  id: number
  user_id: number
  name: string
  role: string
  goal: string
  backstory: string
  tools: string[]
  is_deployed: boolean
  api_key?: string
  created_at: string
}

export interface Execution {
  id: number
  user_id: number
  agent_id: number
  prompt: string
  result: string
  execution_time: number
  created_at: string
}
