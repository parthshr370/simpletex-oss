# Production Deployment Guide

This guide covers deploying the LaTeX Resume Builder for production with the frontend on Vercel and backend on AWS.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Frontend Deployment (Vercel)](#frontend-deployment-vercel)
3. [Backend Deployment (AWS)](#backend-deployment-aws)
4. [Post-Deployment Configuration](#post-deployment-configuration)
5. [Monitoring & Maintenance](#monitoring--maintenance)

## Prerequisites

### Required Accounts
- Vercel account
- AWS account with appropriate permissions
- Google Cloud account (for Gemini API)

### Required Tools
- AWS CLI configured
- Docker installed locally
- Node.js 18+ and pnpm
- Python 3.8+

## Frontend Deployment (Vercel)

### 1. Environment Configuration

Create `frontend/.env.production`:
```bash
# API Configuration
NEXT_PUBLIC_API_URL=https://your-api-domain.com
NEXT_PUBLIC_API_VERSION=v1

# Optional: Analytics
NEXT_PUBLIC_GA_ID=your-google-analytics-id
```

### 2. Update API Endpoints

Create `frontend/lib/config.ts`:
```typescript
export const config = {
  api: {
    baseUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
    endpoints: {
      parseAndEnhance: '/api/parse-and-enhance',
      generateLatex: '/api/generate-enhanced-latex'
    }
  }
};
```

Update `frontend/app/builder/page.tsx` to use the config:
```typescript
import { config } from '@/lib/config';

// Replace hardcoded URLs
const response = await fetch(`${config.api.baseUrl}${config.api.endpoints.parseAndEnhance}`, {
  method: 'POST',
  body: formData
});
```

### 3. Production Optimizations

Update `frontend/next.config.mjs`:
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: false, // Enable for production
  },
  typescript: {
    ignoreBuildErrors: false, // Enable for production
  },
  images: {
    unoptimized: false,
    domains: ['your-cdn-domain.com'],
  },
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
  swcMinify: true,
  experimental: {
    optimizeCss: true,
  },
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        {
          key: 'X-Content-Type-Options',
          value: 'nosniff',
        },
        {
          key: 'X-Frame-Options',
          value: 'DENY',
        },
        {
          key: 'X-XSS-Protection',
          value: '1; mode=block',
        },
      ],
    },
  ],
}

export default nextConfig
```

### 4. Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
cd frontend
vercel --prod

# Set environment variables in Vercel dashboard
```

## Backend Deployment (AWS)

### 1. Create Dockerfile

Create `backend/Dockerfile`:
```dockerfile
FROM python:3.11-slim

# Install system dependencies for LaTeX
RUN apt-get update && apt-get install -y \
    texlive-latex-base \
    texlive-latex-extra \
    texlive-fonts-recommended \
    texlive-xetex \
    texlive-luatex \
    latexmk \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy requirements first for better caching
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Set environment variables
ENV PYTHONUNBUFFERED=1
ENV PORT=8000

# Expose port
EXPOSE 8000

# Run the application
CMD ["uvicorn", "enhanced_main_api:app", "--host", "0.0.0.0", "--port", "8000"]
```

### 2. Update Backend for Production

Create `backend/config.py`:
```python
import os
from typing import List

class Settings:
    # API Settings
    API_KEY: str = os.getenv("API_KEY", "")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    
    # CORS Settings
    ALLOWED_ORIGINS: List[str] = os.getenv(
        "ALLOWED_ORIGINS", 
        "https://your-frontend-domain.vercel.app"
    ).split(",")
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "your-secret-key")
    
    # Rate Limiting
    RATE_LIMIT_REQUESTS: int = int(os.getenv("RATE_LIMIT_REQUESTS", "100"))
    RATE_LIMIT_PERIOD: int = int(os.getenv("RATE_LIMIT_PERIOD", "3600"))
    
    # File Upload
    MAX_UPLOAD_SIZE: int = int(os.getenv("MAX_UPLOAD_SIZE", "10485760"))  # 10MB
    
    # LaTeX Compilation
    LATEX_TIMEOUT: int = int(os.getenv("LATEX_TIMEOUT", "30"))
    
    # AWS Settings (if using S3 for storage)
    AWS_ACCESS_KEY_ID: str = os.getenv("AWS_ACCESS_KEY_ID", "")
    AWS_SECRET_ACCESS_KEY: str = os.getenv("AWS_SECRET_ACCESS_KEY", "")
    AWS_S3_BUCKET: str = os.getenv("AWS_S3_BUCKET", "")
    AWS_REGION: str = os.getenv("AWS_REGION", "us-east-1")

settings = Settings()
```

Update `backend/enhanced_main_api.py`:
```python
from backend.config import settings

# Update CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# Add rate limiting
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

limiter = Limiter(
    key_func=get_remote_address,
    default_limits=[f"{settings.RATE_LIMIT_REQUESTS}/{settings.RATE_LIMIT_PERIOD}s"]
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Add request validation
@app.middleware("http")
async def validate_request_size(request: Request, call_next):
    if request.headers.get("content-length"):
        content_length = int(request.headers["content-length"])
        if content_length > settings.MAX_UPLOAD_SIZE:
            return JSONResponse(
                status_code=413,
                content={"detail": "File too large"}
            )
    response = await call_next(request)
    return response
```

### 3. Deploy to AWS ECS with Fargate

Create `infrastructure/ecs-task-definition.json`:
```json
{
  "family": "latex-resume-builder",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "1024",
  "memory": "2048",
  "containerDefinitions": [
    {
      "name": "backend",
      "image": "${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/latex-resume-builder:latest",
      "portMappings": [
        {
          "containerPort": 8000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "ALLOWED_ORIGINS",
          "value": "https://your-frontend.vercel.app"
        }
      ],
      "secrets": [
        {
          "name": "API_KEY",
          "valueFrom": "arn:aws:secretsmanager:${AWS_REGION}:${AWS_ACCOUNT_ID}:secret:latex-resume-builder/api-key"
        },
        {
          "name": "GEMINI_API_KEY",
          "valueFrom": "arn:aws:secretsmanager:${AWS_REGION}:${AWS_ACCOUNT_ID}:secret:latex-resume-builder/gemini-api-key"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/latex-resume-builder",
          "awslogs-region": "${AWS_REGION}",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ]
}
```

### 4. Deploy Script

Create `deploy-backend.sh`:
```bash
#!/bin/bash

# Configuration
AWS_REGION="us-east-1"
ECR_REPOSITORY="latex-resume-builder"
ECS_CLUSTER="latex-resume-cluster"
ECS_SERVICE="latex-resume-service"

# Build and push Docker image
aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com

docker build -t $ECR_REPOSITORY ./backend
docker tag $ECR_REPOSITORY:latest $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPOSITORY:latest
docker push $AWS_ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$ECR_REPOSITORY:latest

# Update ECS service
aws ecs update-service --cluster $ECS_CLUSTER --service $ECS_SERVICE --force-new-deployment
```

### 5. Alternative: Deploy to AWS Lambda

For a serverless approach, create `backend/lambda_handler.py`:
```python
from mangum import Mangum
from enhanced_main_api import app

# Create Lambda handler
handler = Mangum(app)
```

Update `backend/requirements.txt`:
```txt
# Add Lambda dependencies
mangum==0.17.0
```

## Post-Deployment Configuration

### 1. Set up CloudFront CDN

```yaml
# cloudfront-config.yaml
Distribution:
  Origins:
    - DomainName: your-alb-domain.amazonaws.com
      OriginPath: /
      CustomOriginConfig:
        OriginProtocolPolicy: https-only
  DefaultCacheBehavior:
    TargetOriginId: ALB-Origin
    ViewerProtocolPolicy: redirect-to-https
    AllowedMethods:
      - GET
      - HEAD
      - OPTIONS
      - PUT
      - POST
      - PATCH
      - DELETE
    CachedMethods:
      - GET
      - HEAD
    Compress: true
```

### 2. Configure Auto-scaling

```json
{
  "autoScalingTargetTrackingScalingPolicies": [
    {
      "targetValue": 70.0,
      "predefinedMetricType": "ECSServiceAverageCPUUtilization"
    },
    {
      "targetValue": 80.0,
      "predefinedMetricType": "ECSServiceAverageMemoryUtilization"
    }
  ]
}
```

### 3. Set up Monitoring

Create CloudWatch dashboards and alarms:
```python
# monitoring/cloudwatch_alarms.py
import boto3

cloudwatch = boto3.client('cloudwatch')

# API Response Time Alarm
cloudwatch.put_metric_alarm(
    AlarmName='HighAPIResponseTime',
    ComparisonOperator='GreaterThanThreshold',
    EvaluationPeriods=2,
    MetricName='TargetResponseTime',
    Namespace='AWS/ApplicationELB',
    Period=300,
    Statistic='Average',
    Threshold=2.0,
    ActionsEnabled=True,
    AlarmActions=['arn:aws:sns:region:account-id:notification-topic']
)
```

## Security Checklist

### Frontend
- [ ] Enable CSP headers
- [ ] Implement rate limiting on form submissions
- [ ] Add input validation and sanitization
- [ ] Enable HTTPS only
- [ ] Implement proper error boundaries

### Backend
- [ ] Use AWS Secrets Manager for sensitive data
- [ ] Enable AWS WAF for API protection
- [ ] Implement request signing for API calls
- [ ] Set up VPC with private subnets
- [ ] Enable encryption at rest and in transit
- [ ] Implement API key rotation
- [ ] Add comprehensive logging

### Additional Security Measures

Create `backend/security.py`:
```python
from fastapi import HTTPException, Security, Depends
from fastapi.security import APIKeyHeader
import hashlib
import hmac
import time

API_KEY_HEADER = APIKeyHeader(name="X-API-Key")

async def verify_api_key(api_key: str = Security(API_KEY_HEADER)):
    if not hmac.compare_digest(api_key, settings.API_KEY):
        raise HTTPException(status_code=403, detail="Invalid API Key")
    return api_key

# Add to endpoints
@app.post("/api/generate-enhanced-latex", dependencies=[Depends(verify_api_key)])
async def generate_enhanced_latex(...):
    ...
```

## Monitoring & Maintenance

### 1. Set up Application Monitoring

```python
# backend/monitoring.py
from prometheus_client import Counter, Histogram, generate_latest
from fastapi import Response

# Metrics
request_count = Counter('app_requests_total', 'Total requests')
request_duration = Histogram('app_request_duration_seconds', 'Request duration')
pdf_generation_count = Counter('pdf_generation_total', 'Total PDF generations')
pdf_generation_errors = Counter('pdf_generation_errors_total', 'PDF generation errors')

@app.get("/metrics")
async def metrics():
    return Response(content=generate_latest(), media_type="text/plain")
```

### 2. Error Tracking

```bash
# Install Sentry
pip install sentry-sdk[fastapi]
```

```python
# backend/enhanced_main_api.py
import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration

sentry_sdk.init(
    dsn=os.getenv("SENTRY_DSN"),
    integrations=[FastApiIntegration()],
    traces_sample_rate=0.1,
    environment="production"
)
```

### 3. Backup Strategy

```yaml
# backup-policy.yaml
BackupPlan:
  Rules:
    - RuleName: DailyBackups
      TargetBackupVault: Default
      ScheduleExpression: "cron(0 5 ? * * *)"
      StartWindowMinutes: 60
      CompletionWindowMinutes: 120
      Lifecycle:
        DeleteAfterDays: 30
```

## Cost Optimization

### 1. Use AWS Lambda for Backend (Serverless)
- Pay only for actual usage
- Automatic scaling
- No idle costs

### 2. Implement Caching
```python
from fastapi_cache import FastAPICache
from fastapi_cache.decorator import cache
from fastapi_cache.backends.redis import RedisBackend

@app.on_event("startup")
async def startup():
    redis = aioredis.from_url("redis://your-redis-endpoint")
    FastAPICache.init(RedisBackend(redis), prefix="fastapi-cache")

@app.post("/api/generate-enhanced-latex")
@cache(expire=3600)  # Cache for 1 hour
async def generate_enhanced_latex(...):
    ...
```

### 3. Use S3 for Generated PDFs
```python
import boto3

s3 = boto3.client('s3')

def upload_pdf_to_s3(pdf_content: bytes, key: str):
    s3.put_object(
        Bucket=settings.AWS_S3_BUCKET,
        Key=key,
        Body=pdf_content,
        ContentType='application/pdf',
        CacheControl='max-age=31536000'  # 1 year cache
    )
    
    # Generate presigned URL
    url = s3.generate_presigned_url(
        'get_object',
        Params={'Bucket': settings.AWS_S3_BUCKET, 'Key': key},
        ExpiresIn=3600  # 1 hour
    )
    return url
```

## Troubleshooting

### Common Issues

1. **LaTeX compilation fails in Docker**
   - Ensure all required LaTeX packages are installed
   - Increase memory allocation for container
   - Check for missing fonts

2. **CORS errors**
   - Verify allowed origins configuration
   - Check CloudFront headers forwarding

3. **High latency**
   - Enable CloudFront caching
   - Use connection pooling for database
   - Implement request batching

### Health Checks

```python
@app.get("/health")
async def health_check():
    try:
        # Check LaTeX availability
        result = subprocess.run(["pdflatex", "--version"], capture_output=True)
        latex_ok = result.returncode == 0
        
        # Check API key
        api_key_ok = bool(os.getenv("GEMINI_API_KEY"))
        
        return {
            "status": "healthy" if latex_ok and api_key_ok else "unhealthy",
            "latex": "ok" if latex_ok else "error",
            "api_key": "configured" if api_key_ok else "missing"
        }
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}
```

## Final Checklist

- [ ] All environment variables configured
- [ ] HTTPS enabled on all endpoints
- [ ] Monitoring and alerting set up
- [ ] Backup strategy implemented
- [ ] Security headers configured
- [ ] Rate limiting enabled
- [ ] Error tracking configured
- [ ] Documentation updated
- [ ] Load testing completed
- [ ] Disaster recovery plan in place 