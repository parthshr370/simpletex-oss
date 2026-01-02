import json
from pathlib import Path
from typing import Dict, Any, List, Tuple
import logging
import os

from rich.console import Console
from rich.logging import RichHandler
from camel.models import ModelFactory
from camel.types import ModelPlatformType, ModelType
from camel.agents import ChatAgent
from dotenv import load_dotenv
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


class EnhancedMarkdownGenerator:
    """
    Generates professional Markdown from enhanced resume data with dynamic sections.
    """
    
    def __init__(self):
        # Initialize the Gemini model using CAMEL-AI
        self.model = ModelFactory.create(
            model_platform=ModelPlatformType.GEMINI,
            model_type="gemini-2.5-flash-lite-preview-06-17",
            model_config_dict={
                'temperature': 0.5,
                'max_tokens': 40000
            }
        )
        
        # Load the prompt template
        prompt_path = Path(__file__).parent.parent / "prompts" / "enhanced_markdown_generation_prompt.txt"
        with open(prompt_path, 'r') as f:
            self.prompt_template = f.read()
        
        # Create system message for the markdown generation agent
        system_message = """You are a professional Markdown formatter specializing in resume content. 
Your task is to convert structured resume data into clean, professional Markdown format that:
- Highlights key achievements and skills
- Uses proper formatting for readability
- Maintains a professional tone
- Handles dynamic sections intelligently"""
        
        # Initialize the CAMEL ChatAgent
        self.agent = ChatAgent(
            system_message=system_message,
            model=self.model,
            message_window_size=10
        )
    
    def generate(self, enhanced_data: Dict[str, Any]) -> Tuple[str, Dict[str, int]]:
        """
        Converts structured enhanced resume data into a Markdown string.
        """
        logger.info("Generating Markdown from enhanced data...")
        
        try:
            prompt = self.prompt_template.replace(
                "{enhanced_resume_json}", json.dumps(enhanced_data, indent=2)
            )
            
            response = self.agent.step(prompt)
            
            # Extract token usage
            usage = response.info.get('usage', {})
            token_usage = {
                "prompt_tokens": usage.get('prompt_tokens', 0),
                "completion_tokens": usage.get('completion_tokens', 0),
                "total_tokens": usage.get('total_tokens', 0),
            }
            logger.info(f"[bold blue]Tokens used for Markdown generation: {token_usage['total_tokens']}[/bold blue]")
            
            content = response.msgs[0].content
            markdown_content = self._extract_markdown(content)
            
            logger.info("[bold green]Markdown successfully generated![/bold green]")
            return markdown_content, token_usage

        except Exception as e:
            logger.error(f"Error generating Markdown: {e}", exc_info=True)
            raise
    
    def _extract_markdown(self, content: str) -> str:
        # Clean up any code block markers
        if content.strip().startswith("```markdown"):
            content = content.split("```markdown")[1].split("```")[0].strip()
        elif content.strip().startswith("```"):
            content = content.strip()[3:-3].strip()
        
        return content
    
    def format_skills_section(self, skills_categories: List[Dict[str, Any]]) -> str:
        """
        Formats the dynamic skills categories into Markdown.
        """
        markdown_lines = ["## Technical Skills", ""]
        
        for category in skills_categories:
            category_name = category.get('category_name', 'Skills')
            skills = category.get('skills', [])
            
            # Format as: **Category**: skill1, skill2, skill3
            if skills:
                markdown_lines.append(f"**{category_name}**: {', '.join(skills)}")
                markdown_lines.append("")
        
        return '\n'.join(markdown_lines)
    
    def format_project_section(self, projects: List[Dict[str, Any]]) -> str:
        """
        Formats enhanced projects with detailed bullet points.
        """
        markdown_lines = ["## Projects", ""]
        
        for project in projects:
            # Project header with context if available
            header = f"### {project['name']}"
            if project.get('context'):
                header += f" | *{project['context']}*"
            markdown_lines.append(header)
            markdown_lines.append("")
            
            # Brief description
            if project.get('brief_description'):
                markdown_lines.append(f"*{project['brief_description']}*")
                markdown_lines.append("")
            
            # Detailed points
            for point in project.get('detailed_points', []):
                markdown_lines.append(f"- {point}")
            
            # Technologies
            if project.get('technologies'):
                markdown_lines.append(f"- **Technologies**: {', '.join(project['technologies'])}")
            
            # Outcomes
            for outcome in project.get('outcomes', []):
                markdown_lines.append(f"- **Impact**: {outcome}")
            
            markdown_lines.append("")
        
        return '\n'.join(markdown_lines)

# Example usage
if __name__ == "__main__":
    generator = EnhancedMarkdownGenerator()
    
    # This would typically be the output from the ResumeEnhancer
    sample_data = {
        # ... (sample data)
    }

    markdown_output, tokens = generator.generate(sample_data)
    logger.info(markdown_output)
    logger.info(f"Tokens used: {tokens}")

    # Save to a file
    output_path = os.path.join(
        # ... (existing code)
    )

    with open(output_path, 'w') as f:
        f.write(markdown_output)
    logger.info(f"Markdown content saved to {output_path}") 