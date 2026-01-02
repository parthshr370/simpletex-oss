import json
import os
from pathlib import Path
from typing import Dict, Any, List, Tuple
import logging

from rich.console import Console
from rich.logging import RichHandler
from camel.models import ModelFactory
from camel.types import ModelPlatformType, ModelType
from camel.agents import ChatAgent
from dotenv import load_dotenv
from pydantic import BaseModel, Field

from latex_resume_generator.schemas.enhanced_resume_schema import EnhancedResumeSchema

# --- Rich Console and Logging Setup ---
console = Console()
logging.basicConfig(
    level="INFO",
    format="%(message)s",
    datefmt="[%X]",
    handlers=[RichHandler(console=console, rich_tracebacks=True, show_path=False)],
)
logger = logging.getLogger(__name__)


class ResumeEnhancer:
    """
    An intelligent agent that enhances resume content by:
    - Expanding project descriptions from minimal input
    - Organizing skills into dynamic, contextual categories
    - Enhancing experience descriptions with quantifiable achievements
    - Adding relevant sections based on the content
    """
    
    def __init__(self):
        # Initialize the Gemini model using CAMEL-AI with lower temperature
        self.model = ModelFactory.create(
            model_platform=ModelPlatformType.GEMINI,
            model_type="gemini-2.5-flash-lite-preview-06-17",
            model_config_dict={
                'temperature': 0.5,
                'max_tokens': 40000
            }
        )
        
        # Load the enhancement prompt
        prompt_path = Path(__file__).parent.parent / "prompts" / "resume_enhancement_prompt.txt"
        with open(prompt_path, 'r') as f:
            self.template = f.read()
        
        # Get Pydantic schema format instructions
        self.schema = EnhancedResumeSchema
        self.format_instructions = self._get_pydantic_format_instructions()
        
        # Create system message for the enhancement agent
        system_message = """You are a professional resume enhancement expert. Your task is to take basic resume information and intelligently expand it with:
- Detailed project descriptions with quantifiable achievements
- Dynamic skill categorization based on context
- Enhanced experience descriptions with impact metrics
- Professional summaries tailored to the candidate's background
Always maintain accuracy while making the content more impressive and comprehensive."""
        
        # Initialize the CAMEL ChatAgent
        self.agent = ChatAgent(
            system_message=system_message,
            model=self.model,
            message_window_size=10
        )
        
        # Create specialized agents for specific tasks
        self.project_agent = ChatAgent(
            system_message="You are an expert at expanding project descriptions for resumes. Create detailed, professional descriptions with technical implementation details and quantifiable outcomes.",
            model=self.model
        )
        
        self.skills_agent = ChatAgent(
            system_message="You are an expert at categorizing technical skills. Organize skills into meaningful categories that make sense for the person's profile and role.",
            model=self.model
        )
    
    def _get_pydantic_format_instructions(self) -> str:
        """Generate format instructions from Pydantic schema."""
        schema_json = self.schema.model_json_schema()
        return f"""Output the result as a valid JSON object that conforms to this schema:
{json.dumps(schema_json, indent=2)}

Make sure to include all required fields and follow the exact structure."""
    
    def enhance(self, resume_data: Dict[str, Any]) -> Tuple[Dict[str, Any], Dict[str, int]]:
        """Enhances the resume content using an AI agent."""
        logger.info("Enhancing resume content with AI...")

        try:
            # Prepare the prompt with basic data and format instructions
            prompt = self.template.replace(
                "{parsed_resume_json}", json.dumps(resume_data, indent=2)
            ).replace(
                "{format_instructions}", self.format_instructions
            )
            
            # Send the message to the agent
            response = self.agent.step(prompt)

            # Extract token usage
            usage = response.info.get('usage', {})
            token_usage = {
                "prompt_tokens": usage.get('prompt_tokens', 0),
                "completion_tokens": usage.get('completion_tokens', 0),
                "total_tokens": usage.get('total_tokens', 0),
            }
            logger.info(f"[bold blue]Tokens used for enhancement: {token_usage['total_tokens']}[/bold blue]")

            # Extract the content from response
            content = response.msgs[0].content
            
            # Extract and parse the enhanced data
            enhanced_data = self._extract_json(content)
            
            # Validate with schema
            validated_data = self.schema(**enhanced_data)
            enhanced_data = validated_data.model_dump()
            
            logger.info("[bold green]Resume successfully enhanced![/bold green]")
            return enhanced_data, token_usage
            
        except Exception as e:
            logger.error(f"Error enhancing resume: {e}", exc_info=True)
            raise
    
    def enhance_project_description(self, project_name: str, brief_idea: str, technologies: List[str]) -> Dict[str, Any]:
        """
        Takes a minimal project description and expands it intelligently.
        """
        prompt = f"""
        Given this project information:
        - Name: {project_name}
        - Brief idea: {brief_idea}
        - Technologies: {', '.join(technologies)}
        
        Create a professional, detailed project description suitable for a resume. Include:
        1. A one-line description of what the project does
        2. 3-5 detailed bullet points covering:
           - Technical implementation details
           - Challenges solved
           - Architecture/design decisions
           - Quantifiable impact or outcomes
        3. Any measurable outcomes
        
        Use crisp, professional language with action verbs. Be specific about technical details.
        Format as JSON with keys: brief_description, detailed_points, outcomes
        """
        
        response = self.project_agent.step(prompt)
        content = response.msgs[0].content
        return self._extract_json(content)
    
    def categorize_skills(self, skills_list: List[str], role_context: str) -> List[Dict[str, Any]]:
        """
        Takes a flat list of skills and organizes them into intelligent categories
        based on the role context.
        """
        prompt = f"""
        Given this list of skills: {', '.join(skills_list)}
        And this role context: {role_context}
        
        Organize these skills into meaningful categories that make sense for this person's profile.
        Go beyond just "technical" and "soft" skills. Create categories like:
        - LLM & AI Frameworks
        - Data Processing & Analysis
        - Languages
        - Developer Tools
        - Domain-Specific Skills
        - Research & Documentation
        - etc.
        
        Return as JSON list where each item has:
        - category_name: The category name
        - skills: List of skills in that category
        
        Make sure every skill is categorized appropriately.
        """
        
        response = self.skills_agent.step(prompt)
        content = response.msgs[0].content
        return self._extract_json(content)
    
    def _extract_json(self, content: str) -> Any:
        """Extract JSON from the model's response."""
        content = content.strip()
        
        # If the content is wrapped in ```json blocks, extract it
        if "```json" in content:
            json_str = content.split("```json")[1].split("```")[0].strip()
        elif "```" in content:
            json_str = content.split("```")[1].split("```")[0].strip()
        else:
            # Try to find JSON by looking for { or [
            for start_char in ['{', '[']:
                start_idx = content.find(start_char)
                if start_idx != -1:
                    end_char = '}' if start_char == '{' else ']'
                    end_idx = content.rfind(end_char)
                    if end_idx != -1:
                        json_str = content[start_idx:end_idx + 1]
                        break
            else:
                json_str = content
        
        return json.loads(json_str) 