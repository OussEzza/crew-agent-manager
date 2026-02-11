from crewai import Agent as CrewAgent, Task, Crew
from crewai_tools import SerperDevTool, FileReadTool, WebsiteSearchTool
from langchain_openai import ChatOpenAI
import os
from typing import List, Dict

# Initialize LLM
llm = ChatOpenAI(
    model="gpt-4o-mini",  # or "gpt-3.5-turbo" for cheaper option
    temperature=0.7,
    api_key=os.getenv('OPENAI_API_KEY')
)


def get_tools_by_name(tool_names: List[str]) -> List:
    """
    Get CrewAI tool instances based on tool names.
    
    Args:
        tool_names: List of tool names (e.g., ['web_search', 'file_reader'])
    
    Returns:
        List of tool instances
    """
    available_tools = {
        'web_search': SerperDevTool(),  # Requires SERPER_API_KEY
        'file_reader': FileReadTool(),
        'website_search': WebsiteSearchTool(),
        # Add more tools as needed
    }
    
    tools = []
    for tool_name in tool_names:
        if tool_name in available_tools:
            tools.append(available_tools[tool_name])
    
    return tools


def execute_agent(agent_config: Dict, prompt: str) -> str:
    """
    Execute a CrewAI agent with the given configuration and prompt.
    
    Args:
        agent_config: Dictionary containing agent configuration
            - name: Agent name
            - role: Agent role
            - goal: Agent goal
            - backstory: Agent backstory
            - tools: List of tool names
        prompt: The task prompt for the agent
    
    Returns:
        str: The agent's response
    """
    try:
        # Get tools
        tool_instances = get_tools_by_name(agent_config.get('tools', []))
        
        # Create CrewAI Agent
        crew_agent = CrewAgent(
            role=agent_config['role'],
            goal=agent_config['goal'],
            backstory=agent_config['backstory'],
            tools=tool_instances,
            llm=llm,
            verbose=True,
            allow_delegation=False
        )
        
        # Create Task
        task = Task(
            description=prompt,
            expected_output="A detailed response to the given prompt",
            agent=crew_agent
        )
        
        # Create Crew and Execute
        crew = Crew(
            agents=[crew_agent],
            tasks=[task],
            verbose=True
        )
        
        # Execute and get result
        result = crew.kickoff()
        
        return str(result)
        
    except Exception as e:
        # If execution fails, return error message
        return f"Error executing agent: {str(e)}\n\nPlease ensure OPENAI_API_KEY is set in your .env file."


def execute_agent_simple(agent_config: Dict, prompt: str) -> str:
    """
    Simple agent execution without external tools (faster, no API keys needed except OpenAI).
    
    Args:
        agent_config: Dictionary containing agent configuration
        prompt: The task prompt for the agent
    
    Returns:
        str: The agent's response
    """
    try:
        # Create CrewAI Agent without tools
        crew_agent = CrewAgent(
            role=agent_config['role'],
            goal=agent_config['goal'],
            backstory=agent_config['backstory'],
            tools=[],  # No external tools
            llm=llm,
            verbose=True,
            allow_delegation=False
        )
        
        # Create Task
        task = Task(
            description=prompt,
            expected_output="A comprehensive response based on the agent's role and expertise",
            agent=crew_agent
        )
        
        # Create Crew and Execute
        crew = Crew(
            agents=[crew_agent],
            tasks=[task],
            verbose=True
        )
        
        # Execute and get result
        result = crew.kickoff()
        
        return str(result)
        
    except Exception as e:
        return f"Error executing agent: {str(e)}"