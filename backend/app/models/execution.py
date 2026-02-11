from datetime import datetime
from app import db


class AgentExecution(db.Model):
    """Model to track agent execution history."""
    
    __tablename__ = 'agent_executions'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    agent_id = db.Column(db.Integer, db.ForeignKey('agents.id'), nullable=False, index=True)
    prompt = db.Column(db.Text, nullable=False)  # Input provided by user
    result = db.Column(db.Text, nullable=False)  # Output from agent execution
    execution_time = db.Column(db.Float, nullable=False)  # Time taken in seconds
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False, index=True)
    
    def __repr__(self):
        return f'<AgentExecution {self.id} - Agent: {self.agent_id}>'
    
    def to_dict(self):
        """Convert execution object to dictionary."""
        return {
            'id': self.id,
            'user_id': self.user_id,
            'agent_id': self.agent_id,
            'prompt': self.prompt,
            'result': self.result,
            'execution_time': self.execution_time,
            'created_at': self.created_at.isoformat()
        }