#!/bin/bash

# Resume LaTeX Builder - Development Helper Script

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is installed
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker first."
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose is not installed. Please install Docker Compose first."
        exit 1
    fi
}

# Check if .env file exists
check_env() {
    if [ ! -f .env ]; then
        print_warning ".env file not found. Creating from template..."
        cat > .env << EOF
# Required: Google Gemini API Key
API_KEY=your_gemini_api_key_here
GEMINI_API_KEY=your_gemini_api_key_here

# Required: NextAuth Configuration
NEXTAUTH_SECRET=your_nextauth_secret_here
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Optional: Additional Configuration
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
EOF
        print_warning "Please edit .env file with your actual API keys before running the application."
    fi
}

# Show usage
show_usage() {
    echo "Usage: $0 [COMMAND]"
    echo ""
    echo "Commands:"
    echo "  dev         Start development environment (default)"
    echo "  build       Build Docker images"
    echo "  up          Start all services"
    echo "  down        Stop all services"
    echo "  logs        Show logs"
    echo "  backend     Start only backend service"
    echo "  frontend    Start only frontend service"
    echo "  clean       Clean up Docker images and volumes"
    echo "  status      Show status of services"
    echo "  shell       Open shell in backend container"
    echo "  test        Run tests"
    echo "  help        Show this help message"
}

# Build images
build_images() {
    print_status "Building Docker images..."
    docker-compose build --parallel
    print_success "Images built successfully!"
}

# Start development environment
start_dev() {
    print_status "Starting development environment..."
    docker-compose up --build
}

# Start all services
start_services() {
    print_status "Starting all services..."
    docker-compose up -d --build
    print_success "Services started! Access the application at:"
    echo "  Frontend: http://localhost:3000"
    echo "  Backend:  http://localhost:8000"
    echo "  API Docs: http://localhost:8000/docs"
}

# Stop services
stop_services() {
    print_status "Stopping services..."
    docker-compose down
    print_success "Services stopped!"
}

# Show logs
show_logs() {
    docker-compose logs -f
}

# Start only backend
start_backend() {
    print_status "Starting backend service..."
    docker-compose up --build backend
}

# Start only frontend
start_frontend() {
    print_status "Starting frontend service..."
    docker-compose up --build frontend
}

# Clean up
cleanup() {
    print_status "Cleaning up Docker images and volumes..."
    docker-compose down -v
    docker system prune -f
    print_success "Cleanup complete!"
}

# Show status
show_status() {
    print_status "Service status:"
    docker-compose ps
}

# Open shell in backend container
open_shell() {
    print_status "Opening shell in backend container..."
    docker-compose exec backend bash
}

# Run tests
run_tests() {
    print_status "Running tests..."
    docker-compose run --rm backend python test/run_template_tests.py
}

# Main script logic
main() {
    check_docker
    check_env
    
    case "${1:-dev}" in
        "dev")
            start_dev
            ;;
        "build")
            build_images
            ;;
        "up")
            start_services
            ;;
        "down")
            stop_services
            ;;
        "logs")
            show_logs
            ;;
        "backend")
            start_backend
            ;;
        "frontend")
            start_frontend
            ;;
        "clean")
            cleanup
            ;;
        "status")
            show_status
            ;;
        "shell")
            open_shell
            ;;
        "test")
            run_tests
            ;;
        "help"|"-h"|"--help")
            show_usage
            ;;
        *)
            print_error "Unknown command: $1"
            show_usage
            exit 1
            ;;
    esac
}

# Run main function with all arguments
main "$@" 