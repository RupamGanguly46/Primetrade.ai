# Primetrade.ai — Deployment & Setup Guide

## Local Setup

### 1. Backend (FastAPI + LangGraph)
1. Open a terminal in `backend/`
2. Create virtual env: `python -m venv venv`
3. Activate: `.\venv\Scripts\activate` (Windows) or `source venv/bin/activate` (Mac/Linux)
4. Install deps: `pip install -r requirements.txt`
5. Create `.env` from `.env.example` and add your `GEMINI_API_KEY`.
6. Copy the two CSV datasets into `backend/data/`
7. Run the precompute script: `python scripts/precompute.py` (this generates the homepage graphs)
8. Start server: `uvicorn main:app --reload --port 8000`

### 2. Frontend (React + Vite)
1. Open a terminal in `frontend/`
2. Install deps: `npm install`
3. Create `.env` from `.env.example`. *Note: If you leave the Firebase variables empty, the app will run in "Dev Mock Auth" mode where login bypasses Firebase.*
4. Start dev server: `npm run dev`
5. Open `http://localhost:5173`

---

## AWS Deployment Guide

We will use **AWS Elastic Beanstalk** (or EC2/ECS) for the backend, and **AWS S3 + CloudFront** for the frontend.

### Part 1: Backend Deployment (AWS Elastic Beanstalk / AppRunner)

Using **Docker** is the easiest way to deploy the FastAPI backend.
We provided a `Dockerfile` in the `backend/` directory.

**Via AWS AppRunner (Easiest)**
1. Push your code to GitHub.
2. In AWS Console, go to **App Runner** -> Create Service.
3. Choose "Source code repository" and connect your GitHub.
4. Select the `backend` folder.
5. Build settings: 
   - Runtime: Python 3.11
   - Start command: `uvicorn main:app --host 0.0.0.0 --port 8000`
   - Port: `8000`
6. **Environment Variables**: Add your `GEMINI_API_KEY` and CORS settings (`CORS_ORIGINS=*` or your frontend URL).

**Via AWS EC2 (Manual)**
1. Launch an Ubuntu EC2 instance. Allow HTTP/HTTPS and port 8000.
2. SSH in, install Docker: `sudo apt install docker.io docker-compose`
3. Clone repo, cd to `backend/`
4. Run `sudo docker-compose up -d`
5. (Optional) Set up Nginx as a reverse proxy with SSL via Let's Encrypt.

### Part 2: Frontend Deployment (AWS S3 + CloudFront)

1. In the `frontend/` directory, create a production build:
   ```bash
   # Make sure VITE_API_URL points to your AWS backend URL first!
   npm run build
   ```
2. Go to **AWS S3**, create a new bucket (e.g., `primetrade-frontend`).
3. Under Properties -> Static website hosting -> Enable. Set index document to `index.html`.
4. Under Permissions, uncheck "Block all public access" and add a bucket policy to allow `s3:GetObject`.
5. Upload the contents of the `frontend/dist/` folder to the S3 bucket.
6. (Recommended) Go to **AWS CloudFront**, create a distribution pointing to your S3 bucket to provide HTTPS and global caching.

### Part 3: Firebase Auth

1. Go to [Firebase Console](https://console.firebase.google.com/).
2. Create a project. Enable Authentication (Email/Password & Google).
3. Register a Web App, get the config keys, and put them in your frontend `.env` before running `npm run build`.
4. Generate a Service Account JSON file (Project Settings -> Service Accounts -> Generate new private key).
5. Put that JSON file in your backend environment (or pass it via env variable paths) so the backend can verify tokens.
