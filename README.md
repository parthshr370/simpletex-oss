# AI-Powered LaTeX Resume Generator

This is a full-stack open source application that leverages AI to generate professional, ATS-friendly resumes using multiple LaTeX templates. Users can either fill out a form or upload an existing PDF to have their resume parsed, enhanced, and formatted in real-time.

![Resume Builder](https://i.imgur.com/example.png)

## Features

- **Dual Input Modes**: Create a resume from scratch or upload a PDF.
- **AI-Powered Enhancement**: Uses Google's Gemini models to refine content.
- **Multiple LaTeX Templates**: Choose from `jakes_resume`, `deedy_resume`, `curve_cv`, `tibault_resume`.
- **Live Preview**: Real-time markdown editing.
- **Privacy Focused**: Run it entirely locally on your device.

## Quick Start (Local)

The easiest way to run this application is using the provided helper script with Docker.

### Prerequisites

- [Docker](https://www.docker.com/products/docker-desktop) and Docker Compose installed.
- A Google Gemini API Key (get it from [Google AI Studio](https://makersuite.google.com/app/apikey)).
- (Optional) Google OAuth Credentials for authentication (if you want to test login).

### 1. Setup Environment

Run the setup script to generate your `.env` file:

```bash
./run.sh dev
```

The script will check for a `.env` file and create one if it doesn't exist. **You must edit the `.env` file and add your `GEMINI_API_KEY`**.

### 2. Run Application

Start all services:

```bash
./run.sh up
```

Access the application:
- **Frontend**: http://localhost:3000
- **Backend**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

To stop the application:
```bash
./run.sh down
```

## Manual Setup (No Docker)

If you prefer to run services manually without Docker:

<details>
<summary>Click to expand Manual Setup instructions</summary>

### Backend (Python)

1. Navigate to `backend`:
   ```bash
   cd backend
   ```
2. Create virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # Windows: venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Install LaTeX (Required):
   - **Ubuntu**: `sudo apt-get install texlive-full`
   - **MacOS**: `brew install mactex`
   - **Windows**: Install MiKTeX or TeX Live.
5. Set Environment Variables:
   Copy `env.example` to `.env` and configure your keys.
6. Run server:
   ```bash
   uvicorn enhanced_main_api:app --host 0.0.0.0 --port 8000 --reload
   ```

### Frontend (Node.js)

1. Navigate to `frontend`:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Set Environment Variables:
   Create `.env.local` with your Google Client ID/Secret and NextAuth Secret.
4. Run development server:
   ```bash
   pnpm dev
   ```

</details>

## Deployment

<details>
<summary>Click to expand Cloud Deployment instructions</summary>

### Vercel + DigitalOcean

The project was previously configured for deployment on Vercel (Frontend) and DigitalOcean App Platform (Backend).

#### 1. Frontend → Vercel
1. Import repo to Vercel, set Root Directory to `frontend`.
2. Add Environment Variables:
   - `NEXT_PUBLIC_API_URL`: Backend URL
   - `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`: OAuth credentials
   - `NEXTAUTH_SECRET`: Random string
3. Update `vercel.json` rewrites if necessary.

#### 2. Backend → DigitalOcean / AWS
1. Deploy the `backend` directory using the Dockerfile.
2. Set Environment Variables:
   - `API_KEY` / `GEMINI_API_KEY`: Your AI key
   - `ALLOWED_ORIGINS`: Your frontend domain
3. Ensure the server has LaTeX installed (the Dockerfile handles this).

</details>

## Testing

The project includes a comprehensive test suite to verify the PDF-to-LaTeX pipeline.

```bash
# Run tests using Docker (easiest)
./run.sh test

# Or run manually
pip install -r test/requirements.txt
python test/run_template_tests.py
```

## Project Structure

- `backend/`: FastAPI application, AI agents, LaTeX generation logic.
- `frontend/`: Next.js application, React components.
- `infrastructure/`: Deployment configurations.
- `test/`: End-to-end testing suite.
