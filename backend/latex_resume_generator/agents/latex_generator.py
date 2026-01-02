import json
from pathlib import Path
from typing import Dict, Any
from rich import print

from camel.models import ModelFactory
from camel.types import ModelPlatformType, ModelType
from camel.agents import ChatAgent

# A safe, unique placeholder for our template
PLACEHOLDER = "__RESUME_JSON_GOES_HERE__"

class LaTeXGenerator:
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
        prompt_path = Path(__file__).parent.parent / "prompts" / "markdown_to_latex_prompt.txt"
        with open(prompt_path, 'r') as f:
            self.prompt_template = f.read()
        
        # Create system message for the LaTeX generation agent
        system_message = """You are a LaTeX expert. Your task is to convert Markdown resume content into properly formatted LaTeX code.
Ensure the output is valid LaTeX that will compile without errors."""
        
        # Initialize the CAMEL ChatAgent
        self.agent = ChatAgent(
            system_message=system_message,
            model=self.model,
            message_window_size=10
        )
        
    def generate(self, markdown_content: str) -> str:
        """Converts Markdown resume content to LaTeX format."""
        print("Generating LaTeX from Markdown content...")
        
        try:
            final_prompt = self.prompt_template.replace(
                "{markdown_resume}", markdown_content
            )
            
            # Send to the agent
            response = self.agent.step(final_prompt)
            latex_code = response.msgs[0].content
            
            # Clean up code block markers if present
            if latex_code.strip().startswith("```latex"):
                latex_code = latex_code.split("```latex")[1].split("```")[0].strip()

            print("[bold green]Successfully generated LaTeX code from Markdown.[/bold green]")
            return latex_code
            
        except Exception as e:
            print(f"[bold red]Error generating LaTeX from Markdown:[/bold red] {e}")
            raise 