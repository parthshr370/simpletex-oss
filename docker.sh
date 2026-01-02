#!/bin/bash

# Resume LaTeX Docker Helper Script
# Usage: ./docker.sh [command]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Helper functions
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if docker-compose is available
check_docker() {
    if ! command -v docker-compose &> /dev/null; then
        log_error "docker-compose is not installed or not in PATH"
        exit 1
    fi
    
    if ! docker info &> /dev/null; then
        log_error "Docker daemon is not running"
        exit 1
    fi
}

# Show usage
show_usage() {
    echo "Resume LaTeX Docker Helper"
    echo ""
    echo "Usage: $0 [command]"
    echo ""
    echo "Commands:"
    echo "  start       Build and start all services"
    echo "  stop        Stop all services"
    echo "  restart     Restart all services"
    echo "  logs        Show logs for all services"
    echo "  backend     Build and start backend only"
    echo "  frontend    Build and start frontend only"
    echo "  build       Build all images"
    echo "  clean       Clean up containers and images"
    echo "  test        Test LaTeX installation"
    echo "  shell       Open shell in backend container"
    echo "  status      Show container status"
    echo "  env         Create example .env file"
    echo "  help        Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0 start     # Start everything"
    echo "  $0 backend   # Start only backend"
    echo "  $0 logs      # View logs"
    echo "  $0 clean     # Clean up"
}

# Create environment file
create_env() {
    if [ -f ".env" ]; then
        log_warning ".env file already exists"
        read -p "Overwrite? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            log_info "Keeping existing .env file"
            return 0
        fi
    fi

    log_info "Creating .env file..."
    cat > .env << 'EOF'
# Required: Google Gemini API Key
API_KEY=your_gemini_api_key_here
GEMINI_API_KEY=your_gemini_api_key_here

# Required: NextAuth Configuration
NEXTAUTH_SECRET=your_nextauth_secret_here
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Optional: Additional Configuration
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXTAUTH_URL=http://localhost:3000
EOF
    log_success "Created .env file. Please edit it with your actual values."
}

# Main command handling
case "${1:-help}" in
    "start")
        check_docker
        log_info "Building and starting all services..."
        docker-compose up --build
        ;;
        
    "stop")
        check_docker
        log_info "Stopping all services..."
        docker-compose down
        log_success "All services stopped"
        ;;
        
    "restart")
        check_docker
        log_info "Restarting all services..."
        docker-compose down
        docker-compose up --build
        ;;
        
    "logs")
        check_docker
        log_info "Showing logs for all services..."
        docker-compose logs -f
        ;;
        
    "backend")
        check_docker
        log_info "Building and starting backend only..."
        docker-compose up backend --build
        ;;
        
    "frontend")
        check_docker
        log_info "Building and starting frontend only..."
        docker-compose up frontend --build
        ;;
        
    "build")
        check_docker
        log_info "Building all images..."
        docker-compose build --parallel
        log_success "All images built successfully"
        ;;
        
    "clean")
        check_docker
        log_warning "This will remove all containers, images, and volumes"
        read -p "Are you sure? (y/N): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            log_info "Cleaning up..."
            docker-compose down --rmi all --volumes --remove-orphans
            docker system prune -f
            log_success "Cleanup completed"
        else
            log_info "Cleanup cancelled"
        fi
        ;;
        
    "test")
        check_docker
        log_info "Testing LaTeX installation..."
        if docker-compose exec backend python test_latex.py; then
            log_success "LaTeX test passed"
        else
            log_error "LaTeX test failed"
            exit 1
        fi
        ;;
        
    "shell")
        check_docker
        log_info "Opening shell in backend container..."
        docker-compose exec backend bash
        ;;
        
    "status")
        check_docker
        log_info "Container status:"
        docker-compose ps
        echo ""
        log_info "Resource usage:"
        docker stats --no-stream $(docker-compose ps -q) 2>/dev/null || echo "No running containers"
        ;;
        
    "env")
        create_env
        ;;
        
    "help"|"-h"|"--help")
        show_usage
        ;;
        
    *)
        log_error "Unknown command: $1"
        echo ""
        show_usage
        exit 1
        ;;
esac 