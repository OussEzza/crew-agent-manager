from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
import time
from app import db
from app.models import Agent, AgentExecution, User
from app.services.crewai_service import execute_agent_simple
import os

agents_bp = Blueprint('agents', __name__, url_prefix='/api/agents')


@agents_bp.route('/', methods=['GET'])
@jwt_required()
def list_agents():
    """
    List all agents belonging to the authenticated user.
    
    Returns:
        JSON: List of agent objects
    """
    try:
        user_id = int(get_jwt_identity())
        
        # Query all agents for this user
        agents = Agent.query.filter_by(user_id=user_id).order_by(Agent.created_at.desc()).all()
        
        return jsonify({
            'agents': [agent.to_dict() for agent in agents],
            'count': len(agents)
        }), 200
        
    except Exception as e:
        current_app.logger.error(f'List agents error: {str(e)}')
        return jsonify({'error': 'An error occurred fetching agents'}), 500


@agents_bp.route('/', methods=['POST'])
@jwt_required()
def create_agent():
    """
    Create a new agent for the authenticated user.
    
    Expected JSON:
        {
            "name": "Research Assistant",
            "role": "Researcher",
            "goal": "Find and analyze information",
            "backstory": "Expert researcher with years of experience",
            "tools": ["web_search", "calculator"]  // optional
        }
    """
    try:
        user_id = int(get_jwt_identity())
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['name', 'role', 'goal', 'backstory']
        missing_fields = [field for field in required_fields if not data.get(field)]
        
        if missing_fields:
            return jsonify({
                'error': f'Missing required fields: {", ".join(missing_fields)}'
            }), 400
        
        # Create new agent
        new_agent = Agent(
            user_id=user_id,
            name=data['name'].strip(),
            role=data['role'].strip(),
            goal=data['goal'].strip(),
            backstory=data['backstory'].strip(),
            tools=data.get('tools', [])  # Default to empty list if not provided
        )
        
        db.session.add(new_agent)
        db.session.commit()
        
        current_app.logger.info(f'Agent created: {new_agent.id} by user: {user_id}')
        
        return jsonify({
            'message': 'Agent created successfully',
            'agent': new_agent.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'Create agent error: {str(e)}')
        return jsonify({'error': 'An error occurred creating the agent'}), 500


@agents_bp.route('/<int:agent_id>', methods=['GET'])
@jwt_required()
def get_agent(agent_id):
    """
    Get details of a specific agent.
    
    Args:
        agent_id (int): ID of the agent to retrieve
    """
    try:
        user_id = int(get_jwt_identity())
        
        # Find agent and verify ownership
        agent = Agent.query.filter_by(id=agent_id, user_id=user_id).first()
        
        if not agent:
            return jsonify({'error': 'Agent not found'}), 404
        
        return jsonify({
            'agent': agent.to_dict(include_api_key=True)
        }), 200
        
    except Exception as e:
        current_app.logger.error(f'Get agent error: {str(e)}')
        return jsonify({'error': 'An error occurred fetching the agent'}), 500


@agents_bp.route('/<int:agent_id>', methods=['PUT'])
@jwt_required()
def update_agent(agent_id):
    """
    Update an existing agent.
    
    Expected JSON (all fields optional):
        {
            "name": "Updated Name",
            "role": "Updated Role",
            "goal": "Updated Goal",
            "backstory": "Updated Backstory",
            "tools": ["tool1", "tool2"]
        }
    """
    try:
        user_id = int(get_jwt_identity())
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Find agent and verify ownership
        agent = Agent.query.filter_by(id=agent_id, user_id=user_id).first()
        
        if not agent:
            return jsonify({'error': 'Agent not found'}), 404
        
        # Update fields if provided
        if 'name' in data:
            agent.name = data['name'].strip()
        if 'role' in data:
            agent.role = data['role'].strip()
        if 'goal' in data:
            agent.goal = data['goal'].strip()
        if 'backstory' in data:
            agent.backstory = data['backstory'].strip()
        if 'tools' in data:
            agent.tools = data['tools']
        
        db.session.commit()
        
        current_app.logger.info(f'Agent updated: {agent_id} by user: {user_id}')
        
        return jsonify({
            'message': 'Agent updated successfully',
            'agent': agent.to_dict(include_api_key=True)
        }), 200
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'Update agent error: {str(e)}')
        return jsonify({'error': 'An error occurred updating the agent'}), 500


@agents_bp.route('/<int:agent_id>', methods=['DELETE'])
@jwt_required()
def delete_agent(agent_id):
    """
    Delete an agent and all associated execution history.
    
    Args:
        agent_id (int): ID of the agent to delete
    """
    try:
        user_id = int(get_jwt_identity())
        
        # Find agent and verify ownership
        agent = Agent.query.filter_by(id=agent_id, user_id=user_id).first()
        
        if not agent:
            return jsonify({'error': 'Agent not found'}), 404
        
        # Delete agent (cascade will handle executions)
        db.session.delete(agent)
        db.session.commit()
        
        current_app.logger.info(f'Agent deleted: {agent_id} by user: {user_id}')
        
        return jsonify({
            'message': 'Agent deleted successfully'
        }), 200
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'Delete agent error: {str(e)}')
        return jsonify({'error': 'An error occurred deleting the agent'}), 500


@agents_bp.route('/<int:agent_id>/run', methods=['POST'])
@jwt_required()
def run_agent(agent_id):
    """Execute an agent with a given prompt and save the execution history."""
    try:
        user_id = int(get_jwt_identity())
        data = request.get_json()
        
        if not data or not data.get('prompt'):
            return jsonify({'error': 'Prompt is required'}), 400
        
        prompt = data['prompt'].strip()
        
        # Find agent and verify ownership
        agent = Agent.query.filter_by(id=agent_id, user_id=user_id).first()
        
        if not agent:
            return jsonify({'error': 'Agent not found'}), 404
        
        # Record start time
        start_time = time.time()
        
        # Check if OpenAI API key is configured
        openai_key = os.getenv('OPENAI_API_KEY')
        
        if openai_key:
            # Execute with real CrewAI
            current_app.logger.info(f'Executing agent {agent_id} with CrewAI...')
            
            agent_config = {
                'name': agent.name,
                'role': agent.role,
                'goal': agent.goal,
                'backstory': agent.backstory,
                'tools': agent.tools or []
            }
            
            result = execute_agent_simple(agent_config, prompt)
        else:
            # Fallback to mock response if no API key
            result = f"""⚠️ OpenAI API Key Not Configured

Agent '{agent.name}' (Role: {agent.role}) is ready to execute.

To get real AI responses, please:
1. Get an API key from https://platform.openai.com/api-keys
2. Add to .env: OPENAI_API_KEY=your-key-here
3. Restart the server

Mock Response for: "{prompt}"

This is a simulated response. The agent is configured with:
- Role: {agent.role}
- Goal: {agent.goal}
- Tools: {', '.join(agent.tools) if agent.tools else 'None'}

Once the OpenAI API key is configured, this will be replaced with actual AI-generated responses based on your agent's configuration."""
        
        # Calculate execution time
        execution_time = time.time() - start_time
        
        # Save execution history
        execution = AgentExecution(
            user_id=user_id,
            agent_id=agent_id,
            prompt=prompt,
            result=result,
            execution_time=execution_time
        )
        
        db.session.add(execution)
        db.session.commit()
        
        current_app.logger.info(
            f'Agent {agent_id} executed by user {user_id} in {execution_time:.2f}s'
        )
        
        return jsonify({
            'message': 'Agent executed successfully',
            'execution': execution.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'Run agent error: {str(e)}')
        return jsonify({'error': f'An error occurred executing the agent: {str(e)}'}), 500
    """
    Execute an agent with a given prompt and save the execution history.
    
    Expected JSON:
        {
            "prompt": "Your task prompt here"
        }
    """
    try:
        user_id = int(get_jwt_identity())
        data = request.get_json()
        
        if not data or not data.get('prompt'):
            return jsonify({'error': 'Prompt is required'}), 400
        
        prompt = data['prompt'].strip()
        
        # Find agent and verify ownership
        agent = Agent.query.filter_by(id=agent_id, user_id=user_id).first()
        
        if not agent:
            return jsonify({'error': 'Agent not found'}), 404
        
        # Record start time
        start_time = time.time()
        
        # TODO: Integrate CrewAI agent execution here
        # For now, simulate execution with a sleep
        time.sleep(1)
        
        # Mock result based on agent configuration
        result = f"""Agent '{agent.name}' (Role: {agent.role}) executed successfully!

Goal: {agent.goal}

Response to prompt: "{prompt}"

This is a simulated response. Once CrewAI is integrated, this will contain the actual agent output based on the configured role, goal, backstory, and available tools.

Available tools: {', '.join(agent.tools) if agent.tools else 'None'}"""
        
        # Calculate execution time
        execution_time = time.time() - start_time
        
        # Save execution history
        execution = AgentExecution(
            user_id=user_id,
            agent_id=agent_id,
            prompt=prompt,
            result=result,
            execution_time=execution_time
        )
        
        db.session.add(execution)
        db.session.commit()
        
        current_app.logger.info(
            f'Agent {agent_id} executed by user {user_id} in {execution_time:.2f}s'
        )
        
        return jsonify({
            'message': 'Agent executed successfully',
            'execution': execution.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'Run agent error: {str(e)}')
        return jsonify({'error': 'An error occurred executing the agent'}), 500


@agents_bp.route('/<int:agent_id>/history', methods=['GET'])
@jwt_required()
def get_execution_history(agent_id):
    """
    Get all execution history for a specific agent.
    
    Args:
        agent_id (int): ID of the agent
        
    Query Parameters:
        limit (int): Maximum number of executions to return (default: 50)
        offset (int): Number of executions to skip (default: 0)
    """
    try:
        user_id = int(get_jwt_identity())
        
        # Verify agent exists and belongs to user
        agent = Agent.query.filter_by(id=agent_id, user_id=user_id).first()
        
        if not agent:
            return jsonify({'error': 'Agent not found'}), 404
        
        # Get pagination parameters
        limit = request.args.get('limit', 50, type=int)
        offset = request.args.get('offset', 0, type=int)
        
        # Validate pagination parameters
        if limit < 1 or limit > 100:
            limit = 50
        if offset < 0:
            offset = 0
        
        # Query executions with pagination
        executions_query = AgentExecution.query.filter_by(
            agent_id=agent_id,
            user_id=user_id
        ).order_by(AgentExecution.created_at.desc())
        
        total_count = executions_query.count()
        executions = executions_query.limit(limit).offset(offset).all()
        
        return jsonify({
            'executions': [execution.to_dict() for execution in executions],
            'total_count': total_count,
            'limit': limit,
            'offset': offset
        }), 200
        
    except Exception as e:
        current_app.logger.error(f'Get execution history error: {str(e)}')
        return jsonify({'error': 'An error occurred fetching execution history'}), 500


@agents_bp.route('/<int:agent_id>/deploy', methods=['POST'])
@jwt_required()
def deploy_agent(agent_id):
    """Deploy an agent by generating a unique API key."""
    try:
        user_id = int(get_jwt_identity())
        
        agent = Agent.query.filter_by(id=agent_id, user_id=user_id).first()
        
        if not agent:
            return jsonify({'error': 'Agent not found'}), 404
        
        if agent.is_deployed and agent.api_key:
            return jsonify({
                'message': 'Agent is already deployed',
                'agent': agent.to_dict(include_api_key=True),
                'api_key': agent.api_key,  # Explicit API key
                'deployment_url': f"{os.getenv('BACKEND_URL', 'http://localhost:5000')}/api/agents/{agent_id}/execute"
            }), 200
        
        agent.generate_api_key()
        db.session.commit()
        
        current_app.logger.info(f'Agent deployed: {agent_id} by user: {user_id}')
        
        return jsonify({
            'message': 'Agent deployed successfully',
            'agent': agent.to_dict(include_api_key=True),
            'api_key': agent.api_key,  # Explicit API key
            'deployment_url': f"{os.getenv('BACKEND_URL', 'http://localhost:5000')}/api/agents/{agent_id}/execute"
        }), 200
        
    except Exception as e:
        db.session.rollback()
        current_app.logger.error(f'Deploy agent error: {str(e)}')
        return jsonify({'error': 'An error occurred deploying the agent'}), 500