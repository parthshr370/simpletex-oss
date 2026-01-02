#!/bin/bash

# AWS ECS Deployment Script for LaTeX Resume Builder Backend
# Usage: ./deploy-backend.sh [environment]

set -e

# Configuration
ENVIRONMENT=${1:-production}
AWS_REGION=${AWS_REGION:-us-east-1}
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR_REPOSITORY="latex-resume-builder"
ECS_CLUSTER="latex-resume-cluster-${ENVIRONMENT}"
ECS_SERVICE="latex-resume-service-${ENVIRONMENT}"
ECS_TASK_FAMILY="latex-resume-task-${ENVIRONMENT}"

echo "🚀 Deploying LaTeX Resume Builder Backend to ${ENVIRONMENT}"
echo "📍 Region: ${AWS_REGION}"
echo "🏢 Account: ${AWS_ACCOUNT_ID}"

# Step 1: Build Docker image
echo "🔨 Building Docker image..."
cd backend
docker build -t ${ECR_REPOSITORY}:latest .
docker tag ${ECR_REPOSITORY}:latest ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY}:latest
docker tag ${ECR_REPOSITORY}:latest ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY}:${ENVIRONMENT}-$(date +%Y%m%d%H%M%S)

# Step 2: Push to ECR
echo "📤 Pushing to ECR..."
aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com
docker push ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY}:latest
docker push ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY}:${ENVIRONMENT}-$(date +%Y%m%d%H%M%S)

# Step 3: Update ECS task definition
echo "📝 Updating ECS task definition..."
TASK_DEFINITION=$(aws ecs describe-task-definition --task-definition ${ECS_TASK_FAMILY} --region ${AWS_REGION})
NEW_TASK_DEFINITION=$(echo $TASK_DEFINITION | jq --arg IMAGE "${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY}:latest" '.taskDefinition | .containerDefinitions[0].image = $IMAGE | del(.taskDefinitionArn) | del(.revision) | del(.status) | del(.requiresAttributes) | del(.compatibilities) | del(.registeredAt) | del(.registeredBy)')
aws ecs register-task-definition --region ${AWS_REGION} --cli-input-json "$NEW_TASK_DEFINITION"

# Step 4: Update ECS service
echo "🔄 Updating ECS service..."
aws ecs update-service --cluster ${ECS_CLUSTER} --service ${ECS_SERVICE} --task-definition ${ECS_TASK_FAMILY} --force-new-deployment --region ${AWS_REGION}

# Step 5: Wait for deployment to complete
echo "⏳ Waiting for deployment to complete..."
aws ecs wait services-stable --cluster ${ECS_CLUSTER} --services ${ECS_SERVICE} --region ${AWS_REGION}

echo "✅ Deployment complete!"

# Get the service URL
SERVICE_URL=$(aws ecs describe-services --cluster ${ECS_CLUSTER} --services ${ECS_SERVICE} --region ${AWS_REGION} --query 'services[0].loadBalancers[0].targetGroupArn' --output text)
if [ "$SERVICE_URL" != "None" ]; then
    ALB_ARN=$(aws elbv2 describe-target-groups --target-group-arns $SERVICE_URL --query 'TargetGroups[0].LoadBalancerArns[0]' --output text)
    ALB_DNS=$(aws elbv2 describe-load-balancers --load-balancer-arns $ALB_ARN --query 'LoadBalancers[0].DNSName' --output text)
    echo "🌐 Service URL: https://${ALB_DNS}"
fi 