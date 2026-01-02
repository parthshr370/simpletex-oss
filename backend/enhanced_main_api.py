import os
import sys
import base64
import subprocess
import json
import shutil
from io import BytesIO
from typing import Optional, Dict, Any
import logging
import re

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from rich.console import Console
from rich.logging import RichHandler
from rich import print as rprint
from rich.panel import Panel
from rich.table import Table

# Define the project root within the container
PROJECT_ROOT = os.path.abspath(os.path.dirname(__file__))

# --- Environment Variable Setup ---
load_dotenv()
if "API_KEY" in os.environ:
    os.environ["GEMINI_API_KEY"] = os.environ["API_KEY"]

# Import enhanced modules
from latex_resume_generator.agents.resume_parser import ResumeParser
from latex_resume_generator.agents.resume_enhancer import ResumeEnhancer
from latex_resume_generator.agents.enhanced_markdown_generator import EnhancedMarkdownGenerator
from latex_resume_generator.agents.enhanced_latex_generator import EnhancedLaTeXGenerator
from latex_resume_generator.utils.pdf_reader import extract_text_from_pdf
from latex_resume_generator.schemas.resume_schema import ResumeSchema
from latex_resume_generator.schemas.enhanced_resume_schema import EnhancedResumeSchema

# --- Rich Console and Logging Setup ---
console = Console()
logging.basicConfig(
    level="INFO",
    format="%(message)s",
    datefmt="[%X]",
    handlers=[RichHandler(console=console, rich_tracebacks=True)],
)
logger = logging.getLogger("rich")

console.print(Panel.fit("[bold green]Enhanced Resume Generator API Started[/]", border_style="blue"))

# --- Helper Function for PDF Compilation ---
def compile_latex_to_pdf(latex_file_path: str, output_dir: str, engine: str = "pdflatex"):
    """Compiles a .tex file to a .pdf using a specified engine."""
    try:
        # Run the specified engine twice to resolve references
        for _ in range(2):
            command = [
                "env", "-i", "PATH=/usr/bin:/bin:/usr/local/bin", 
                f"/usr/bin/{engine}", "-output-directory", output_dir, 
                "-interaction=nonstopmode", latex_file_path
            ]
            process = subprocess.run(command, check=True, capture_output=True, text=True, timeout=30)
        return True, process.stdout
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired, FileNotFoundError) as e:
        log = getattr(e, 'stdout', '') + "\n" + getattr(e, 'stderr', '')
        if isinstance(e, FileNotFoundError):
            log = f"{engine} command not found. Please install a LaTeX distribution (e.g., TeX Live)."
        # Check if PDF was created despite errors
        if isinstance(e, subprocess.CalledProcessError) and e.returncode == 1:
            pdf_path = os.path.join(output_dir, os.path.splitext(os.path.basename(latex_file_path))[0] + ".pdf")
            if os.path.exists(pdf_path):
                return True, log
        return False, log

def escape_latex_special_chars(text: str) -> str:
    """
    Escapes special LaTeX characters in a given string.
    """
    if not isinstance(text, str):
        return text
    
    conv = {
        '&': r'\&',
        '%': r'\%',
        '$': r'\$',
        '#': r'\#',
        '_': r'\_',
        '{': r'\{',
        '}': r'\}',
        '~': r'\textasciitilde{}',
        '^': r'\textasciicircum{}',
        '\\': r'\textbackslash{}',
        '<': r'\textless{}',
        '>': r'\textgreater{}',
    }
    regex = re.compile('|'.join(re.escape(str(key)) for key in sorted(conv.keys(), key=lambda item: - len(item))))
    return regex.sub(lambda match: conv[match.group()], text)

# --- FastAPI App Initialization ---
app = FastAPI(title="Enhanced Resume Generator API")

# Import configuration
from config import settings

# --- CORS Configuration ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
    max_age=3600,
)

# --- Pydantic Models ---
class EnhancedGenerationResponse(BaseModel):
    original_json: str
    enhanced_json: str
    markdown_str: str

class EnhancedFinalGenerationResponse(BaseModel):
    latex_str: str
    pdf_b64: str
    enhanced_data: Dict[str, Any]

# --- API Endpoints ---

@app.post("/api/parse-and-enhance", response_model=EnhancedGenerationResponse)
async def parse_and_enhance_resume(
    file: Optional[UploadFile] = File(None),
    resume_data_json: Optional[str] = Form(None),
    enhance: bool = Form(True)
):
    """
    Parses a resume from PDF or JSON and optionally enhances it with AI.
    """
    total_tokens_used = 0
    with console.status("[bold yellow]Processing /api/parse-and-enhance...") as status:
        try:
            # --- Logging Request Details ---
            request_panel = Panel(
                f"[bold]Source:[/bold] {'PDF Upload' if file else 'JSON Data'}\n"
                f"[bold]Enhance Mode:[/bold] {enhance}",
                title="[cyan]Incoming Request: /api/parse-and-enhance[/cyan]",
                border_style="cyan"
            )
            console.print(request_panel)
            
            status.update("[yellow]Initializing AI agents...")
            if not os.getenv("GEMINI_API_KEY"):
                logger.error("GEMINI_API_KEY not found on server.")
                raise HTTPException(status_code=500, detail="API_KEY not found on server.")
            
            status.update("[yellow]Parsing resume data...")
            logger.info("Step 1: Parsing resume data...")
            if file:
                contents = await file.read()
                pdf_text = extract_text_from_pdf(BytesIO(contents))
                if not pdf_text.strip():
                    logger.error("Could not extract text from PDF.")
                    raise HTTPException(status_code=400, detail="Could not extract text from PDF.")
                parser = ResumeParser()
                parsed_data, tokens = parser.parse(pdf_text)
                total_tokens_used += tokens.get("total_tokens", 0)
            elif resume_data_json:
                parsed_data = json.loads(resume_data_json)
            else:
                logger.error("Either file or resume_data_json must be provided.")
                raise HTTPException(status_code=400, detail="Either file or resume_data_json must be provided.")
            logger.info("✅ Parsing complete.")
            
            original_json = json.dumps(parsed_data, indent=2)
            
            if enhance:
                status.update("[yellow]Enhancing resume with AI...")
                logger.info("Step 2: Enhancing resume content...")
                enhancer = ResumeEnhancer()
                enhanced_data, tokens = enhancer.enhance(parsed_data)
                total_tokens_used += tokens.get("total_tokens", 0)
                logger.info("✅ Enhancement complete.")
            else:
                logger.info("Step 2: Skipping enhancement.")
                enhanced_data = parsed_data
            
            status.update("[yellow]Generating Markdown content...")
            logger.info("Step 3: Generating Markdown...")
            markdown_generator = EnhancedMarkdownGenerator()
            markdown_content, tokens = markdown_generator.generate(enhanced_data)
            total_tokens_used += tokens.get("total_tokens", 0)
            logger.info("✅ Markdown generation complete.")

            console.print(Panel(f"[bold green]Request successfully completed[/bold green]\n[bold yellow]Total tokens used: {total_tokens_used}[/bold yellow]", border_style="green"))
            return EnhancedGenerationResponse(
                original_json=original_json,
                enhanced_json=json.dumps(enhanced_data, indent=2),
                markdown_str=markdown_content
            )

        except json.JSONDecodeError:
            logger.error("Invalid JSON format in resume_data_json.")
            raise HTTPException(status_code=400, detail="Invalid JSON format in resume_data_json.")
        except Exception as e:
            logger.exception(f"Error in parse_and_enhance: {e}")
            raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/generate-enhanced-latex", response_model=EnhancedFinalGenerationResponse)
async def generate_enhanced_latex(
    markdown_str: str = Form(...),
    enhanced_data_json: str = Form(...),
    template_name: str = Form("jakes_resume"),
    custom_template_str: Optional[str] = Form(None),
    style_preferences: Optional[str] = Form(None)
):
    """
    Generates enhanced LaTeX and PDF from markdown and data.
    """
    total_tokens_used = 0
    with console.status("[bold yellow]Processing /api/generate-enhanced-latex...") as status:
        try:
            # Template name mapping to handle display names vs directory names
            template_mapping = {
                "Jake's Resume": "jakes_resume",
                "jakes_resume": "jakes_resume",
                "Tibault's Résumé": "tibault_resume",
                "tibault_resume": "tibault_resume",
                "Curve CV": "curve_cv",
                "curve_cv": "curve_cv",
            }
            
            # Handle custom template case
            if template_name == "byot":
                if not custom_template_str:
                    raise HTTPException(status_code=400, detail="Custom template string is required for BYOT template.")
                normalized_template = "byot"
                is_custom_template = True
            else:
                # Normalize template name
                normalized_template = template_mapping.get(template_name, template_name)
                is_custom_template = False
            
            # --- Logging Request Details ---
            table = Table(title="[cyan]Incoming Request: /api/generate-enhanced-latex[/cyan]", border_style="cyan")
            table.add_column("Parameter", style="bold")
            table.add_column("Value")
            table.add_row("Template Name", f"{template_name} → {normalized_template}")
            table.add_row("Template Type", "Custom (BYOT)" if is_custom_template else "Preset")
            table.add_row("Markdown Length", f"{len(markdown_str)} chars")
            table.add_row("Style Preferences", str(style_preferences))
            console.print(table)

            status.update("[yellow]Initializing AI agents...")
            if not os.getenv("GEMINI_API_KEY"):
                logger.error("API_KEY not found on server.")
                raise HTTPException(status_code=500, detail="API_KEY not found on server.")
            
            enhanced_data = json.loads(enhanced_data_json)
            style_prefs = json.loads(style_preferences) if style_preferences else None
            forced_condensed = False
            
            status.update(f"[yellow]Step 1: Generating LaTeX for template '{normalized_template}'...")
            logger.info(f"Step 1: Generating LaTeX for template '{normalized_template}'...")
            latex_generator = EnhancedLaTeXGenerator()
            
            # Handle template reading based on type
            if is_custom_template:
                template_content = custom_template_str
                engine = "pdflatex"  # Default engine for custom templates
                
                # Custom template validation removed for simplicity
            else:
                template_dir = os.path.join(PROJECT_ROOT, "latex_resume_generator", "templates", normalized_template)
                template_path = os.path.join(template_dir, "template.tex")
                with open(template_path, 'r') as f:
                    template_content = f.read()

                cfg_path = os.path.join(template_dir, "template.cfg")
                if os.path.exists(cfg_path):
                    with open(cfg_path, 'r') as f:
                        config_lines = f.readlines()
                        cfg = {}
                        for line in config_lines:
                            if '=' in line:
                                key, value = line.strip().split('=', 1)
                                cfg[key.strip()] = value.strip()

                        engine = cfg.get("engine", "pdflatex")
                        if cfg.get("condensed", "false").lower() == "true":
                            forced_condensed = True
                else:
                    engine = "pdflatex"
            
            latex_str, tokens = latex_generator.generate(
                markdown_content=markdown_str,
                template_content=template_content,
                template_name=normalized_template,
                style_preferences=style_prefs,
                force_condensed=forced_condensed
            )
            total_tokens_used += tokens.get("total_tokens", 0)

            # --- Step 2: Compile LaTeX to PDF ---
            status.update("[yellow]Step 2: Compiling LaTeX to PDF...")
            logger.info("Step 2: Compiling LaTeX to PDF...")
            output_dir = os.path.join(PROJECT_ROOT, "backend", "latex_resume_generator", "output", normalized_template)
            os.makedirs(output_dir, exist_ok=True)
            
            for f in os.listdir(output_dir):
                if f.endswith(('.tex', '.pdf', '.aux', '.log', '.out')):
                    os.remove(os.path.join(output_dir, f))
            
            # Copy template files only for preset templates
            if not is_custom_template:
                for item in os.listdir(template_dir):
                    if item.endswith(('.cls', '.sty')):
                        shutil.copy(os.path.join(template_dir, item), output_dir)
            
            temp_latex_path = os.path.join(output_dir, "enhanced_resume.tex")
            with open(temp_latex_path, "w") as f:
                f.write(latex_str)
            logger.info("✅ Output directory prepared.")

            status.update(f"[yellow]Step 3: Compiling PDF using '{engine}'...")
            logger.info(f"Step 3: Compiling PDF using '{engine}'...")
            success, log = compile_latex_to_pdf(temp_latex_path, output_dir, engine)
            
            pdf_path = os.path.join(output_dir, "enhanced_resume.pdf")
            
            if not success or not os.path.exists(pdf_path):
                error_detail = {"message": "Failed to compile LaTeX to PDF.", "log": log, "latex_code": latex_str}
                logger.error(f"LaTeX Compilation Error: {log}")
                raise HTTPException(status_code=422, detail={"message": "LaTeX compilation failed. Please check your template syntax.", "log": log})
            
            logger.info("✅ PDF compilation successful.")
            
            status.update("[yellow]Step 4: Encoding PDF...")
            logger.info("Step 4: Encoding PDF...")
            with open(pdf_path, "rb") as pdf_file:
                pdf_content = pdf_file.read()
                pdf_b64 = base64.b64encode(pdf_content).decode('utf-8')
                logger.info(f"✅ PDF encoded successfully. Size: {len(pdf_content)} bytes, Base64 length: {len(pdf_b64)}")

            # --- Final Response ---
            logger.info("✅ Request completed successfully.")
            console.print(Panel(f"[bold green]Request successfully completed[/bold green]\n[bold yellow]Total tokens used: {total_tokens_used}[/bold yellow]", border_style="green"))
            return EnhancedFinalGenerationResponse(
                latex_str=latex_str,
                pdf_b64=pdf_b64,
                enhanced_data=enhanced_data
            )
        
        except HTTPException as e:
            # Re-raise HTTP exceptions directly
            raise e
        except Exception as e:
            logger.exception(f"Error in generate_enhanced_latex: {e}")
            raise HTTPException(status_code=500, detail=str(e))


@app.get("/")
def read_root():
    return {
        "status": "ok",
        "message": "Enhanced Resume Generator API",
        "version": "1.0.0",
        "endpoints": [
            "/api/parse-and-enhance",
            "/api/generate-enhanced-latex",
            "/health"
        ]
    }

@app.get("/health")
async def health_check():
    """Health check endpoint for monitoring."""
    try:
        # Check LaTeX availability
        result = subprocess.run(["pdflatex", "--version"], capture_output=True, timeout=5)
        latex_ok = result.returncode == 0
        
        # Check API key configuration
        api_key_ok = bool(os.getenv("GEMINI_API_KEY") or os.getenv("API_KEY"))
        
        return {
            "status": "healthy" if latex_ok and api_key_ok else "unhealthy",
            "checks": {
                "latex": "ok" if latex_ok else "error",
                "api_key": "configured" if api_key_ok else "missing"
            },
            "timestamp": subprocess.check_output(["date", "-u", "+%Y-%m-%dT%H:%M:%SZ"]).decode().strip()
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e),
            "timestamp": subprocess.check_output(["date", "-u", "+%Y-%m-%dT%H:%M:%SZ"]).decode().strip()
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000) 