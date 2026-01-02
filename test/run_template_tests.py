import os
import sys
import argparse
import json
import shutil
import subprocess
import logging
from pathlib import Path
from typing import List, Dict, Any, Tuple

from rich.console import Console
from rich.logging import RichHandler
from rich.panel import Panel
from rich.table import Table
from rich.live import Live
from rich.spinner import Spinner

# --- Setup for Rich Logging ---
console = Console(force_terminal=True)
logging.basicConfig(
    level="INFO",
    format="%(message)s",
    datefmt="[%X]",
    handlers=[RichHandler(console=console, rich_tracebacks=True, show_path=False)],
)
logger = logging.getLogger("rich")


# --- Project Path Setup ---
# This allows the script to import modules from the 'backend' directory
# by adding the project's root to the system path.
def setup_project_path():
    """Sets up the system path to include the project root."""
    try:
        project_root = Path(__file__).resolve().parent.parent
        backend_path = project_root / "backend"
        if str(project_root) not in sys.path:
            sys.path.insert(0, str(project_root))
        if str(backend_path) not in sys.path:
            sys.path.insert(0, str(backend_path))
        logger.info(f"Project root added to sys.path: [cyan]{project_root}[/cyan]")
    except NameError:
        # Fallback for environments where __file__ is not defined
        project_root = Path(".").resolve()
        if str(project_root) not in sys.path:
            sys.path.insert(0, str(project_root))
        logger.warning(
            "Could not resolve __file__, using current directory as project root."
        )


setup_project_path()

# --- Dynamic Imports after Path Setup ---
try:
    from latex_resume_generator.agents.resume_parser import ResumeParser
    from latex_resume_generator.agents.resume_enhancer import ResumeEnhancer
    from latex_resume_generator.agents.enhanced_markdown_generator import (
        EnhancedMarkdownGenerator,
    )
    from latex_resume_generator.agents.enhanced_latex_generator import (
        EnhancedLaTeXGenerator,
    )
    from latex_resume_generator.utils.pdf_reader import extract_text_from_pdf
except ImportError as e:
    logger.error(f"Failed to import project modules: {e}")
    logger.error(
        "Please ensure the script is run from the project root and that the backend structure is correct."
    )
    sys.exit(1)

# --- Test Configuration ---
# API Key is needed for the AI agents
API_KEY = os.getenv("API_KEY")
if not API_KEY:
    logger.warning("API_KEY environment variable not set. Loading from .env file.")
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parent.parent / ".env")
    API_KEY = os.getenv("API_KEY")

if not API_KEY:
    logger.error(
        "API_KEY not found in environment or .env file. AI-powered features will fail."
    )
    sys.exit(1)

PROJECT_ROOT = Path(__file__).resolve().parent.parent
TEMPLATES_DIR = PROJECT_ROOT / "backend/latex_resume_generator/templates"
TEST_OUTPUT_DIR = PROJECT_ROOT / "test/output"


def get_available_templates() -> List[str]:
    """Scans the templates directory to find available templates."""
    if not TEMPLATES_DIR.is_dir():
        return []
    return sorted(
        [
            d.name
            for d in TEMPLATES_DIR.iterdir()
            if d.is_dir() and (d / "template.tex").exists()
        ]
    )


def compile_latex_to_pdf(
    latex_file_path: Path, output_dir: Path, engine: str
) -> Tuple[bool, str]:
    """
    Compiles a .tex file to a .pdf using a specified engine.
    This function assumes the .tex file and all necessary support files (.cls, .sty)
    are already in the output_dir.
    """
    engine_path = shutil.which(engine)
    if not engine_path:
        return (
            False,
            f"{engine} command not found. Please ensure a LaTeX distribution is installed and in your system's PATH.",
        )

    command = [
        engine_path,
        "-output-directory",
        str(output_dir),
        "-interaction=nonstopmode",
        str(latex_file_path.name),
    ]

    try:
        # Run twice to ensure all references (like table of contents, citations) are correctly generated.
        for i in range(2):
            process = subprocess.run(
                command, capture_output=True, text=True, cwd=output_dir, timeout=45
            )
            # If the first run fails catastrophically, no need to run again.
            if process.returncode != 0 and i == 0:
                break

        pdf_path = output_dir / f"{latex_file_path.stem}.pdf"

        # A successful run has a return code of 0 and a generated PDF.
        if pdf_path.exists() and process.returncode == 0:
            return True, "Compilation successful."
        else:
            # If compilation fails, provide the log file for debugging.
            log_path = output_dir / f"{latex_file_path.stem}.log"
            log_content = (
                log_path.read_text(encoding="utf-8", errors="ignore")
                if log_path.exists()
                else "Log file not found. Stdout:\n"
                + process.stdout
                + "\nStderr:\n"
                + process.stderr
            )
            return False, log_content

    except subprocess.TimeoutExpired:
        return (
            False,
            f"Compilation timed out after 45 seconds. The .tex file may have an unrecoverable error.",
        )
    except Exception as e:
        logger.error(f"An unexpected error occurred during compilation: {e}")
        return False, str(e)


def main(templates_to_test: List[str], resume_pdf_path: str, enhance: bool):
    """Main function to run the template testing pipeline."""
    enhancement_status = (
        "[bold green]Enabled[/bold green]"
        if enhance
        else "[bold red]Disabled[/bold red]"
    )
    console.print(
        Panel.fit(
            f"[bold magenta]LaTeX Resume Template Test Suite[/bold magenta]\nEnhancement: {enhancement_status}",
            border_style="magenta",
        )
    )

    if not Path(resume_pdf_path).exists():
        logger.error(f"Resume PDF not found at: [red]{resume_pdf_path}[/red]")
        logger.info("Please place your sample resume in the 'test/resumes/' directory.")
        sys.exit(1)

    if not templates_to_test:
        logger.warning("No valid templates specified or found. Exiting.")
        sys.exit(0)

    TEST_OUTPUT_DIR.mkdir(exist_ok=True)

    # --- Step 1: Parse, Enhance, and Generate Master Markdown ---
    # This part is done only once to be efficient.
    with Live(
        Spinner("dots", text="[bold yellow]Preparing base content...[/bold yellow]"),
        console=console,
    ) as live:
        pdf_text = extract_text_from_pdf(resume_pdf_path)
        parser = ResumeParser(api_key=API_KEY)
        parsed_data = parser.parse(pdf_text)

        enhanced_data = (
            ResumeEnhancer(api_key=API_KEY).enhance(parsed_data)
            if enhance
            else parsed_data
        )

        markdown_content = EnhancedMarkdownGenerator(api_key=API_KEY).generate(
            enhanced_data
        )
    logger.info("✅ Base content prepared successfully.")

    # --- Step 2: Test Each Template Sequentially ---
    results = []
    latex_generator = EnhancedLaTeXGenerator(api_key=API_KEY)

    for template_name in templates_to_test:
        logger.info(
            f"--- Testing Template: [bold yellow]{template_name}[/bold yellow] ---"
        )

        with console.status(f"[cyan]Processing {template_name}...[/cyan]") as status:
            # 1. Prepare a clean output directory for this specific template
            status.update(f"[cyan]Preparing directory for {template_name}...[/cyan]")
            template_output_dir = TEST_OUTPUT_DIR / template_name
            shutil.rmtree(template_output_dir, ignore_errors=True)
            template_output_dir.mkdir(parents=True)

            # 2. Generate the LaTeX string for the template
            status.update(f"[cyan]Generating LaTeX for {template_name}...[/cyan]")
            latex_str = latex_generator.generate(
                markdown_content=markdown_content,
                template_name=template_name,
                style_preferences=None,
            )
            latex_path = template_output_dir / "resume.tex"
            latex_path.write_text(latex_str, encoding="utf-8")

            # 3. Copy necessary support files (.cls, .sty) from the template source
            template_source_dir = TEMPLATES_DIR / template_name
            for item in template_source_dir.iterdir():
                if item.name.endswith((".cls", ".sty")):
                    shutil.copy(item, template_output_dir)

            # 4. Determine the correct LaTeX engine for this template
            engine = "pdflatex"
            config_path = template_source_dir / "template.cfg"
            if config_path.exists():
                with open(config_path, "r") as f:
                    for line in f:
                        if line.startswith("engine="):
                            engine = line.strip().split("=")[1]
                            logger.info(
                                f"Using custom engine '[bold yellow]{engine}[/bold yellow]' for '{template_name}'"
                            )
                            break

            # 5. Compile the PDF
            status.update(
                f"[bold cyan]Compiling {template_name} with {engine}...[/bold cyan]"
            )
            success, log_or_message = compile_latex_to_pdf(
                latex_path, template_output_dir, engine
            )

        # 6. Report the result
        if success:
            logger.info(
                f"[green]SUCCESS[/green] - Template '{template_name}' compiled successfully."
            )
            results.append(
                {
                    "template": template_name,
                    "status": "[bold green]Pass[/bold green]",
                    "details": f"PDF generated at {template_output_dir / 'resume.pdf'}",
                }
            )
        else:
            logger.error(
                f"[red]FAILURE[/red] - Template '{template_name}' failed to compile."
            )
            console.print(
                Panel(
                    log_or_message,
                    title=f"[bold red]{template_name} - Compilation Log[/bold red]",
                    border_style="red",
                    expand=False,
                )
            )
            results.append(
                {
                    "template": template_name,
                    "status": "[bold red]Fail[/bold red]",
                    "details": "Compilation error. See log above.",
                }
            )

    # --- Step 3: Report Summary ---
    summary_table = Table(
        title="[bold blue]Test Suite Summary[/bold blue]", border_style="blue"
    )
    summary_table.add_column("Template", style="cyan", no_wrap=True)
    summary_table.add_column("Status", style="magenta")
    summary_table.add_column("Details", style="yellow")

    for res in results:
        summary_table.add_row(res["template"], res["status"], res["details"])

    console.print(summary_table)

    failed_count = sum(1 for r in results if "Fail" in r["status"])
    if failed_count > 0:
        logger.error(f"{failed_count} template(s) failed. Check logs above.")
        sys.exit(1)
    else:
        logger.info("[bold green]All templates passed successfully![/bold green]")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Test suite for LaTeX resume templates."
    )
    available_templates = get_available_templates()

    parser.add_argument(
        "templates",
        nargs="*",
        default=available_templates,
        help=f"Which templates to test. Defaults to all available: {', '.join(available_templates)}",
    )
    parser.add_argument(
        "--resume",
        type=str,
        default="test/resumes/sample_resume.pdf",
        help="Path to the sample resume PDF to use for testing.",
    )
    parser.add_argument(
        "--no-enhance",
        action="store_false",
        dest="enhance",
        help="Disable the AI enhancement step for testing.",
    )
    parser.set_defaults(enhance=True)

    args = parser.parse_args()

    valid_templates_to_test = [t for t in args.templates if t in available_templates]
    invalid_templates = [t for t in args.templates if t not in available_templates]

    if invalid_templates:
        logger.warning(
            f"The following specified templates do not exist and will be skipped: [yellow]{', '.join(invalid_templates)}[/yellow]"
        )

    main(
        templates_to_test=valid_templates_to_test,
        resume_pdf_path=args.resume,
        enhance=args.enhance,
    )
