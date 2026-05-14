# Primetrade.ai — AWS Free Tier Deployment Guide

> **Yes, this is fully possible on AWS free tier!**
> Backend on EC2 t2.micro (750 hrs/month free) + Frontend on S3+CloudFront (5 GB free).

---

## Architecture Overview

```
[Browser] → [CloudFront HTTPS] → [S3 Bucket] (React SPA)
                   │
                   │ API calls
                   ▼
            [EC2 t2.micro :8000]
              Docker → FastAPI
```

---

## Part 1 — Prepare Firebase Credentials (for EC2)

Since we can't put `firebase-service-account.json` on GitHub, we store it as an inline env var.

**On your local machine**, run this once:

```bash
cd e:\Primetrade.ai\backend

# Windows PowerShell:
python -c "import json; data=json.load(open('firebase-service-account.json')); print(json.dumps(data))"
```

Copy the output (a single long JSON string). You'll paste it as `FIREBASE_CREDENTIALS_JSON` on EC2.

---

## Part 2 — Backend: Launch EC2 t3.micro

> **Note:** AWS shows t3.micro (not t2.micro) as the free-tier eligible option in many regions and newer accounts. t3.micro is actually slightly better — burstable 2 vCPU, 1 GB RAM.

### 2.1 Launch the Instance

1. Go to **AWS Console → EC2 → Launch Instance**
2. Settings:
   - **Name**: `primetrade-backend`
   - **AMI**: `Amazon Linux 2023` (free tier eligible ✓)
   - **Instance type**: `t3.micro` ← select this (free tier eligible ✓)
   - **Key pair**: Create a new one → download the `.pem` file → **save it safely**

### 2.2 Configure Security Group

Add these inbound rules:

| Type | Port | Source | Purpose |
|------|------|--------|---------|
| SSH | 22 | My IP | SSH access |
| Custom TCP | 8000 | 0.0.0.0/0 | FastAPI backend |

### 2.3 Edit the Bootstrap Script

Open `infra/ec2-userdata.sh` and **replace all placeholder values**:

```bash
GEMINI_API_KEY=REPLACE_WITH_YOUR_GEMINI_KEY
HUGGINGFACE_API_KEY=REPLACE_WITH_YOUR_HF_KEY
FIREBASE_CREDENTIALS_JSON=REPLACE_WITH_MINIFIED_JSON_OF_SERVICE_ACCOUNT
CORS_ORIGINS=REPLACE_WITH_YOUR_CLOUDFRONT_URL   # or * temporarily
```

### 2.4 Paste User Data

In the EC2 Launch wizard:
- Expand **"Advanced details"** → scroll to **"User data"**
- Paste the **entire contents** of `infra/ec2-userdata.sh` (with your values filled in)
- Click **Launch Instance**

### 2.5 Verify Backend

After ~3 minutes (boot + Docker build):

```bash
# From your local machine (replace IP with your EC2 public IP)
curl http://YOUR_EC2_PUBLIC_IP:8000/health
# Expected: {"status":"ok","version":"1.0.0"}
```

**Note your EC2 public IP** — you'll need it for the frontend.

---

## Part 3 — Frontend: S3 + CloudFront

### 3.1 Create S3 Bucket

1. Go to **AWS Console → S3 → Create bucket**
2. Settings:
   - **Bucket name**: `primetrade-frontend` (must be globally unique — add your name)
   - **Region**: Same region as your EC2
   - **Block all public access**: ❌ **UNCHECK** (we need public access for static hosting)
   - Enable **Versioning** (optional, recommended)

3. After creation → **Properties** tab → **Static website hosting** → Enable
   - Index document: `index.html`
   - Error document: `index.html` ← important for React Router SPA

4. **Permissions** tab → **Bucket policy** → Edit → Paste:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:partition:s3:::YOUR_BUCKET_NAME/*"
    }
  ]
}
```
Replace `YOUR_BUCKET_NAME` with your actual bucket name.

### 3.2 Create CloudFront Distribution (adds HTTPS)

1. Go to **AWS Console → CloudFront → Create Distribution**
2. Settings:
   - **Origin domain**: Select your S3 bucket (use the S3 website endpoint, not the REST endpoint)
   - **Default cache behavior → Viewer protocol policy**: `Redirect HTTP to HTTPS`
   - **Error pages**: Add custom error response:
     - HTTP error code: `403` → Response page path: `/index.html` → HTTP response code: `200`
     - HTTP error code: `404` → Response page path: `/index.html` → HTTP response code: `200`
   - Leave everything else as default
3. Click **Create Distribution** → note the **Distribution Domain Name** (e.g. `abc123.cloudfront.net`)

### 3.3 Set Up GitHub Secrets

Go to your GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**

Add these secrets:

| Secret Name | Value |
|-------------|-------|
| `AWS_ACCESS_KEY_ID` | Your IAM access key ID |
| `AWS_SECRET_ACCESS_KEY` | Your IAM secret access key |
| `AWS_REGION` | e.g. `us-east-1` |
| `AWS_S3_BUCKET_NAME` | e.g. `primetrade-frontend` |
| `AWS_CLOUDFRONT_DISTRIBUTION_ID` | e.g. `E1ABCXYZ123` |
| `EC2_HOST` | Your EC2 public IP |
| `EC2_SSH_PRIVATE_KEY` | Contents of your `.pem` key file |
| `VITE_API_URL` | `http://YOUR_EC2_PUBLIC_IP:8000` |
| `VITE_FIREBASE_API_KEY` | From Firebase console |
| `VITE_FIREBASE_AUTH_DOMAIN` | From Firebase console |
| `VITE_FIREBASE_PROJECT_ID` | From Firebase console |
| `VITE_FIREBASE_STORAGE_BUCKET` | From Firebase console |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | From Firebase console |
| `VITE_FIREBASE_APP_ID` | From Firebase console |

### 3.4 Create IAM User for GitHub Actions

1. Go to **AWS Console → IAM → Users → Create user**
2. Name: `github-actions-primetrade`
3. Attach these policies:
   - `AmazonS3FullAccess` ← for S3 deploy
   - `CloudFrontFullAccess` ← for cache invalidation
4. Create **Access Key** → paste into GitHub Secrets above

### 3.5 Trigger First Deployment

```bash
# From your local machine:
git add -A
git commit -m "chore: trigger deployment"
git push origin main
```

Watch the **GitHub Actions** tab → two workflows will run:
- `Deploy Frontend to S3` 
- `Deploy Backend to EC2`

---

## Part 4 — Update CORS

Once your CloudFront URL is available (e.g. `https://abc123.cloudfront.net`), update the backend CORS:

1. SSH into EC2:
```bash
ssh -i your-key.pem ec2-user@YOUR_EC2_IP
```

2. Edit the env file:
```bash
nano /opt/primetrade/backend/.env.prod
# Change: CORS_ORIGINS=https://abc123.cloudfront.net
```

3. Restart container:
```bash
cd /opt/primetrade/backend
docker-compose -f docker-compose.prod.yml up -d
```

---

## Free Tier Summary

| Service | Free Tier Limit | Expected Usage |
|---------|----------------|----------------|
| EC2 t3.micro | 750 hrs/month (12 months) | ~720 hrs/month ✓ |
| S3 Storage | 5 GB | <100 MB ✓ |
| S3 Requests | 20,000 GET / 2,000 PUT | Low ✓ |
| CloudFront | 50 GB transfer, 10M requests | Low ✓ |
| GitHub Actions | 2,000 min/month | ~5 min/deploy ✓ |

> **After 12 months**, EC2 t2.micro costs ~$8.50/month. CloudFront and S3 remain very cheap.

---

## Troubleshooting

```bash
# SSH into EC2
ssh -i your-key.pem ec2-user@YOUR_EC2_IP

# Check if container is running
docker ps

# View backend logs
docker logs primetrade-api --tail 50

# Check bootstrap log (first boot)
cat /var/log/primetrade-setup.log

# Manually rebuild and restart
cd /opt/primetrade/backend
source .env.prod
docker-compose -f docker-compose.prod.yml up -d --build

# Test health endpoint
curl http://localhost:8000/health
```
