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
from dotenv import load_dotenv

# --- Rich Console and Logging Setup ---
console = Console()
logging.basicConfig(
    level="INFO",
    format="%(message)s",
    datefmt="[%X]",
    handlers=[RichHandler(console=console, rich_tracebacks=True, show_path=False)],
)
logger = logging.getLogger(__name__)


class EnhancedLaTeXGenerator:
    """
    Generates professional LaTeX code from enhanced Markdown content.
    Produces output similar to high-quality technical resumes.
    """
    
    def __init__(self):
        # Initialize the Gemini model using CAMEL-AI with very low temperature
        self.model = ModelFactory.create(
            model_platform=ModelPlatformType.GEMINI,
            model_type="gemini-2.5-flash-lite-preview-06-17",
            model_config_dict={
                'temperature': 0.5,
                'max_tokens': 40000
            }
        )
        
        # Load the default enhanced LaTeX generation prompt
        prompt_path = Path(__file__).parent.parent / "prompts" / "enhanced_latex_generation_prompt.txt"
        with open(prompt_path, 'r') as f:
            self.default_prompt_template = f.read()
        
        # Create system message for the LaTeX generation agent
        system_message = """You are a LaTeX expert specializing in professional resume typesetting. 
Your task is to convert Markdown resumes into beautifully formatted LaTeX documents that:
- Use appropriate LaTeX packages and commands
- Maintain clean, readable structure
- Follow best practices for resume formatting
- Produce compile-ready LaTeX code without errors
Always ensure the output is valid LaTeX that will compile successfully."""
        
        # Initialize the CAMEL ChatAgent
        self.agent = ChatAgent(
            system_message=system_message,
            model=self.model,
            message_window_size=10
        )
    
    def generate(
        self,
        markdown_content: str,
        template_content: str,
        template_name: str,
        style_preferences: Dict[str, Any] = None,
        force_condensed: bool = False
    ) -> Tuple[str, Dict[str, int]]:
        """
        Converts Markdown resume content to a complete LaTeX document.
        """
        logger.info(f"Generating LaTeX for template: {template_name}...")

        try:
            # Check for template-specific prompt first
            prompt_template = self.default_prompt_template
            if template_name:
                specific_prompt_path = Path(__file__).parent.parent / "prompts" / f"{template_name}_latex_prompt.txt"
                if specific_prompt_path.exists():
                    logger.info(f"[bold cyan]Using template-specific prompt for {template_name}[/bold cyan]")
                    with open(specific_prompt_path, 'r') as f:
                        prompt_template = f.read()

            # Priority 1: Use custom template string if provided
            if template_content:
                logger.info("[bold cyan]Using user-provided custom LaTeX template.[/bold cyan]")
                template_content = template_content
            # Priority 2: Load template from file if a name is given
            elif template_name:
                logger.info(f"[bold cyan]Loading file-based template: {template_name}[/bold cyan]")
                template_path = Path(__file__).parent.parent / "templates" / template_name / "template.tex"
                if template_path.exists():
                    with open(template_path, 'r') as f:
                        template_content = f.read()
                # Special handling for tibault_resume was here, but it's being removed,
                # so this simplified logic is sufficient.
            
            # Prepare the prompt
            prompt = prompt_template.replace(
                "{markdown_resume}", markdown_content
            ).replace(
                "{latex_template}", template_content
            )
            
            # Add style preferences if provided
            if style_preferences:
                style_info = f"\nStyle preferences: {json.dumps(style_preferences, indent=2)}"
                prompt += style_info
            
            # Send to the agent
            response = self.agent.step(prompt)
            
            # Extract token usage
            usage = response.info.get('usage', {})
            token_usage = {
                "prompt_tokens": usage.get('prompt_tokens', 0),
                "completion_tokens": usage.get('completion_tokens', 0),
                "total_tokens": usage.get('total_tokens', 0),
            }
            logger.info(f"[bold blue]Tokens used for LaTeX generation: {token_usage['total_tokens']}[/bold blue]")

            content = response.msgs[0].content
            latex_code = self._extract_latex(content)
            
            logger.info("[bold green]LaTeX successfully generated![/bold green]")
            return latex_code, token_usage

        except Exception as e:
            logger.error(f"Error generating LaTeX: {e}", exc_info=True)
            raise
    
    def _extract_latex(self, content: str) -> str:
        # Clean up code block markers if present
        if content.strip().startswith("```latex"):
            content = content.split("```latex")[1].split("```")[0].strip()
        elif content.strip().startswith("```"):
            content = content.strip()[3:-3].strip()
        return content
    
    def validate_latex(self, latex_code: str) -> bool:
        """
        Basic validation to ensure LaTeX code has required structure.
        """
        required_elements = [
            r"\documentclass",
            r"\begin{document}",
            r"\end{document}",
        ]
        
        for element in required_elements:
            if element not in latex_code:
                logger.warning(f"[bold yellow]Warning: Missing {element} in LaTeX code[/bold yellow]")
                return False
        
        return True

if __name__ == "__main__":
    # Example usage
    sample_markdown = "# Jane Doe\n\n## Experience\n..."
    sample_template = "\\documentclass{article}\\begin{document}...\\end{document}"

    generator = EnhancedLaTeXGenerator()
    latex_output, tokens = generator.generate(sample_markdown, sample_template, "jakes_resume")
    logger.info(latex_output)
    logger.info(f"Tokens used: {tokens}")

    # Save to a file
    output_path = os.path.join(
        Path(__file__).parent.parent / "output" / "jakes_resume" / "enhanced_resume.tex"
    )
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, 'w') as f:
        f.write(latex_output)
    logger.info(f"LaTeX output saved to {output_path}") 