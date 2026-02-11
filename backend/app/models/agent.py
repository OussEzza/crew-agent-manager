from datetime import datetime
import secrets
from app import db


class Agent(db.Model):
    """Agent model representing AI agents created by users."""
    
    __tablename__ = 'agents'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    name = db.Column(db.String(100), nullable=False)
    role = db.Column(db.String(100), nullable=False)
    goal = db.Column(db.Text, nullable=False)
    backstory = db.Column(db.Text, nullable=False)
    tools = db.Column(db.JSON, default=list)  # Store as JSON array
    is_deployed = db.Column(db.Boolean, default=False, nullable=False)
    api_key = db.Column(db.String(64), unique=True, nullable=True, index=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    
    # Relationships
    executions = db.relationship('AgentExecution', backref='agent', lazy=True, cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<Agent {self.name} (ID: {self.id})>'
    
    def generate_api_key(self):
        """Generate a unique API key for the agent."""
        # Generate a secure random 32-byte hex string (64 characters)
        self.api_key = secrets.token_hex(32)
        self.is_deployed = True
    
    def to_dict(self, include_api_key=False):
        """Convert agent object to dictionary."""
        data = {
            'id': self.id,
            'user_id': self.user_id,
            'name': self.name,
            'role': self.role,
            'goal': self.goal,
            'backstory': self.backstory,
            'tools': self.tools,
            'is_deployed': self.is_deployed,
            'created_at': self.created_at.isoformat()
        }
        
        # Only include API key if explicitly requested and agent is deployed
        if include_api_key and self.is_deployed and self.api_key:
            data['api_key'] = self.api_key
        
        return data