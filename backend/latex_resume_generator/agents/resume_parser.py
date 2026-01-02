import json
import os
from pathlib import Path
from typing import Dict, Any, Tuple
import logging

from rich.console import Console
from rich.logging import RichHandler
from camel.models import ModelFactory
from camel.types import ModelPlatformType, ModelType
from camel.agents import ChatAgent
from camel.messages import BaseMessage
from dotenv import load_dotenv

from latex_resume_generator.schemas.resume_schema import ResumeSchema

# --- Rich Console and Logging Setup ---
console = Console()
logging.basicConfig(
    level="INFO",
    format="%(message)s",
    datefmt="[%X]",
    handlers=[RichHandler(console=console, rich_tracebacks=True, show_path=False)],
)
logger = logging.getLogger(__name__)


class ResumeParser:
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
        
        # Load prompt template
        prompt_path = Path(__file__).parent.parent / "prompts" / "resume_parsing_prompt.txt"
        with open(prompt_path, 'r') as f:
            self.template = f.read()
        
        # Get Pydantic schema format instructions
        self.schema = ResumeSchema
        self.format_instructions = self._get_pydantic_format_instructions()
        
        # Create system message for the agent
        system_message = """You are a professional resume parser. Your task is to extract structured information from resume text and return it in the specified JSON format. Be accurate and comprehensive in extracting all relevant information."""
        
        # Initialize the CAMEL ChatAgent
        self.agent = ChatAgent(
            system_message=system_message,
            model=self.model,
            message_window_size=10
        )
        
    def _get_pydantic_format_instructions(self) -> str:
        """Generate format instructions from Pydantic schema."""
        schema_json = self.schema.model_json_schema()
        return f"""Output the result as a valid JSON object that conforms to this schema:
{json.dumps(schema_json, indent=2)}

Make sure to include all required fields and follow the exact structure."""
        
    def parse(self, resume_text: str) -> Tuple[Dict[str, Any], Dict[str, int]]:
        """Convert raw resume text to structured JSON format."""
        logger.info("Parsing resume text to structured JSON...")
        
        try:
            # Prepare the prompt with resume text and format instructions
            prompt = self.template.replace(
                "{resume_text}", resume_text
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
            logger.info(f"[bold blue]Tokens used for parsing: {token_usage['total_tokens']}[/bold blue]")

            # Extract the content from response
            content = response.msgs[0].content
            
            # Try to extract JSON from the response
            structured_data = self._extract_json(content)
            
            # Validate with Pydantic schema
            validated_data = self.schema(**structured_data)
            structured_data = validated_data.model_dump()
            
            # Post-process to handle null values
            if structured_data.get('summary') is None:
                structured_data['summary'] = "Professional with diverse experience and skills."
            
            # Ensure all experiences have positions
            for exp in structured_data.get('experience', []):
                if exp.get('position') is None:
                    exp['position'] = "Professional Role"
            
            # Ensure skills have both technical and soft arrays
            if 'skills' in structured_data:
                if not structured_data['skills'].get('technical'):
                    structured_data['skills']['technical'] = []
                if not structured_data['skills'].get('soft'):
                    structured_data['skills']['soft'] = []
            
            logger.info("[bold green]Resume successfully parsed to structured JSON![/bold green]")
            return structured_data, token_usage
            
        except Exception as e:
            logger.error(f"Error parsing resume text: {e}", exc_info=True)
            raise
    
    def _extract_json(self, content: str) -> Dict[str, Any]:
        """Extract JSON from the model's response."""
        # Try to find JSON in the content
        content = content.strip()
        
        # If the content is wrapped in ```json blocks, extract it
        if "```json" in content:
            json_str = content.split("```json")[1].split("```")[0].strip()
        elif "```" in content:
            json_str = content.split("```")[1].split("```")[0].strip()
        else:
            # Try to find JSON by looking for { and }
            start_idx = content.find('{')
            end_idx = content.rfind('}')
            if start_idx != -1 and end_idx != -1:
                json_str = content[start_idx:end_idx + 1]
            else:
                json_str = content
        
        return json.loads(json_str)


if __name__ == "__main__":
    # Load environment variables from .env file
    dotenv_path = os.path.join(os.path.dirname(__file__), "..", "..", "..", ".env")
    load_dotenv()
    API_KEY = os.getenv("API_KEY")

    if not API_KEY:
        raise ValueError("API_KEY not found in environment variables.")
    os.environ["GEMINI_API_KEY"] = API_KEY

    # Example usage
    resume_parser = ResumeParser()

    # You can replace this with actual resume text
    sample_resume_text = """
    John Doe
    Software Engineer
    ...
    """

    parsed_resume, tokens = resume_parser.parse(sample_resume_text)
    logger.info(parsed_resume)
    logger.info(f"Tokens used: {tokens}")
    logger.info(type(parsed_resume))

    # Save the parsed resume to a JSON file
    output_path = os.path.join(
        os.path.dirname(__file__), "..", "output", "resume_structured.json"
    )
    with open(output_path, "w") as f:
        json.dump(parsed_resume, f, indent=4)

    logger.info(f"Parsed resume saved to {output_path}") 