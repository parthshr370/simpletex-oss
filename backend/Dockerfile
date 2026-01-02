# Use Python 3.10 slim image
FROM python:3.10-slim

# Set environment variables
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONPATH=/app
ENV PORT=8000

# --- Installation Fix for Network/Proxy Issues ---
# First, install the tools needed for secure package list updates.
# This helps resolve "NOSPLIT" and "certificate verify failed" errors.
RUN apt-get update && apt-get install -y --no-install-recommends \
    debian-archive-keyring \
    ca-certificates \
    gnupg \
    && update-ca-certificates

# Now, install the main dependencies with a clean package list.
RUN apt-get update && apt-get install -y --no-install-recommends \
    # Essential LaTeX packages
    texlive-base \
    texlive-latex-base \
    texlive-latex-recommended \
    texlive-latex-extra \
    # Font packages
    texlive-fonts-recommended \
    texlive-fonts-extra \
    texlive-font-utils \
    cm-super \
    lmodern \
    # Engines
    texlive-xetex \
    texlive-luatex \
    # Specialized packages for resumes
    texlive-science \
    texlive-pictures \
    texlive-humanities \
    texlive-plain-generic \
    texlive-publishers \
    # Bibliography support
    texlive-bibtex-extra \
    # Build tools
    latexmk \
    biber \
    # System utilities
    curl \
    wget \
    git \
    ghostscript \
    # Clean up apt cache
    && rm -rf /var/lib/apt/lists/* \
    && apt-get clean

# Set SSL certificate paths for Python/pip to use the system CA bundle
ENV SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt
ENV REQUESTS_CA_BUNDLE=/etc/ssl/certs/ca-certificates.crt

# Install uv - the fast Python package installer
RUN pip install --no-cache-dir uv

# Verify LaTeX installation and create font cache
RUN pdflatex --version && \
    xelatex --version && \
    lualatex --version && \
    latexmk --version && \
    biber --version && \
    echo "LaTeX installation verified successfully"

# Create non-root user for security
RUN useradd -m -u 1000 appuser && \
    mkdir -p /app && \
    chown -R appuser:appuser /app

# Set working directory
WORKDIR /app

# Copy requirements first for better Docker layer caching
COPY --chown=appuser:appuser requirements.txt .

# Install Python dependencies using uv
RUN uv pip install --system --no-cache-dir --native-tls -r requirements.txt

# Copy the entire backend directory structure
COPY --chown=appuser:appuser . .

# Test LaTeX installation to ensure everything works
RUN python test_latex.py

# Create necessary directories with proper permissions
RUN mkdir -p /app/latex_resume_generator/output && \
    mkdir -p /app/logs && \
    chown -R appuser:appuser /app/latex_resume_generator/output && \
    chown -R appuser:appuser /app/logs

# Switch to non-root user
USER appuser

# Health check to ensure the application is running
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# Expose the port
EXPOSE 8000

# Run the application using uvicorn directly (not python script)
CMD ["uvicorn", "enhanced_main_api:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--log-level", "info"] 