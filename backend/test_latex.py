#!/usr/bin/env python3
"""
LaTeX Installation Test Script
Tests all LaTeX engines and common packages used in resume templates.
"""

import subprocess
import tempfile
import os
from pathlib import Path

def run_command(cmd, description):
    """Run a command and report success/failure."""
    try:
        result = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=30)
        if result.returncode == 0:
            print(f"✅ {description}")
            return True
        else:
            print(f"❌ {description}")
            print(f"   Error: {result.stderr}")
            return False
    except subprocess.TimeoutExpired:
        print(f"⏰ {description} - Timeout")
        return False
    except Exception as e:
        print(f"❌ {description} - Exception: {e}")
        return False

def test_latex_engines():
    """Test all LaTeX engines."""
    print("\n🔧 Testing LaTeX Engines:")
    
    engines = [
        ("pdflatex --version", "PDFLaTeX"),
        ("xelatex --version", "XeLaTeX"),
        ("lualatex --version", "LuaLaTeX"),
        ("latexmk --version", "Latexmk"),
        ("biber --version", "Biber")
    ]
    
    results = []
    for cmd, name in engines:
        results.append(run_command(cmd, name))
    
    return all(results)

def test_latex_compilation():
    """Test actual LaTeX compilation with common packages."""
    print("\n📄 Testing LaTeX Compilation:")
    
    # Test document with common resume packages
    test_document = r"""
\documentclass[letterpaper,11pt]{article}

% Common resume packages
\usepackage{latexsym}
\usepackage[empty]{fullpage}
\usepackage{titlesec}
\usepackage{marvosym}
\usepackage[usenames,dvipsnames]{color}
\usepackage{verbatim}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}
\usepackage{fancyhdr}
\usepackage[english]{babel}
\usepackage{tabularx}
\usepackage{fontawesome5}
\usepackage{microtype}
\usepackage{xurl}

% XeLaTeX specific packages
\usepackage{fontspec}
\usepackage{xunicode}
\usepackage{xltxtra}

\begin{document}
\title{Test Document}
\author{LaTeX Test}
\date{\today}
\maketitle

\section{Test Section}
This is a test document to verify LaTeX installation.

\subsection{Features Test}
\begin{itemize}
    \item Bullet points work
    \item \textbf{Bold text} works
    \item \textit{Italic text} works
    \item \href{https://example.com}{Links} work
\end{itemize}

\begin{tabular}{|l|l|}
\hline
Feature & Status \\
\hline
Tables & Working \\
Colors & \textcolor{blue}{Working} \\
\hline
\end{tabular}

\end{document}
"""
    
    with tempfile.TemporaryDirectory() as tmpdir:
        tex_file = Path(tmpdir) / "test.tex"
        tex_file.write_text(test_document)
        
        # Test different engines
        engines = [
            ("pdflatex", "PDFLaTeX Compilation"),
            ("xelatex", "XeLaTeX Compilation"),
            ("lualatex", "LuaLaTeX Compilation")
        ]
        
        results = []
        for engine, description in engines:
            cmd = f"cd {tmpdir} && {engine} -interaction=nonstopmode test.tex"
            success = run_command(cmd, description)
            results.append(success)
            
            # Check if PDF was generated
            pdf_file = Path(tmpdir) / "test.pdf"
            if success and pdf_file.exists():
                print(f"   📄 PDF generated successfully ({pdf_file.stat().st_size} bytes)")
            elif success:
                print(f"   ⚠️  Command succeeded but no PDF found")
                # Even if the command runs, no PDF is a failure
                results[-1] = False
        
        return all(results)

def test_template_specific_packages():
    """Test packages specific to our resume templates."""
    print("\n📦 Testing Template-Specific Packages:")
    
    # Test a minimal document with template-specific packages
    template_test = r"""
\documentclass{article}
\usepackage{array}
\usepackage{longtable}
\usepackage{xparse}
\usepackage{iftex}
\usepackage{geometry}
\usepackage{graphicx}
\usepackage{xcolor}
\usepackage{comment}
\usepackage{simpleicons}
\begin{document}
Template packages test.
\end{document}
"""
    
    with tempfile.TemporaryDirectory() as tmpdir:
        tex_file = Path(tmpdir) / "template_test.tex"
        tex_file.write_text(template_test)
        
        cmd = f"cd {tmpdir} && pdflatex -interaction=nonstopmode template_test.tex"
        return run_command(cmd, "Template-specific packages")

def main():
    """Run all LaTeX tests."""
    print("🚀 Starting LaTeX Installation Tests")
    print("=" * 50)
    
    tests = [
        ("LaTeX Engines", test_latex_engines),
        ("LaTeX Compilation", test_latex_compilation),
        ("Template Packages", test_template_specific_packages)
    ]
    
    results = []
    for test_name, test_func in tests:
        try:
            result = test_func()
            results.append(result)
        except Exception as e:
            print(f"❌ {test_name} failed with exception: {e}")
            results.append(False)
    
    print("\n" + "=" * 50)
    print("📊 Test Summary:")
    
    if all(results):
        print("🎉 All tests passed! LaTeX installation is complete and working.")
    else:
        print("⚠️  Some tests failed. LaTeX installation may be incomplete.")
        print("Check the errors above and ensure all required packages are installed.")

if __name__ == "__main__":
    main() 