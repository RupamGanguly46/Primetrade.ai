#!/bin/bash
# ══════════════════════════════════════════════════════════════════════
#  Primetrade.ai — EC2 Bootstrap Script (Amazon Linux 2023)
#  Paste this entire script into the "User Data" field when launching
#  your EC2 t2.micro instance. It runs once on first boot.
# ══════════════════════════════════════════════════════════════════════
set -euxo pipefail

LOG_FILE="/var/log/primetrade-setup.log"
exec > >(tee -a "$LOG_FILE") 2>&1

echo "=== [$(date)] Starting Primetrade.ai EC2 bootstrap ==="

# ── 1. System Update ──────────────────────────────────────────────────
dnf update -y

# ── 2. Install Docker ─────────────────────────────────────────────────
dnf install -y docker git
systemctl enable docker
systemctl start docker
usermod -aG docker ec2-user

# ── 3. Install Docker Compose v2 ──────────────────────────────────────
DOCKER_COMPOSE_VERSION="v2.27.0"
mkdir -p /usr/local/lib/docker/cli-plugins
curl -SL "https://github.com/docker/compose/releases/download/${DOCKER_COMPOSE_VERSION}/docker-compose-linux-x86_64" \
     -o /usr/local/lib/docker/cli-plugins/docker-compose
chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
ln -sf /usr/local/lib/docker/cli-plugins/docker-compose /usr/local/bin/docker-compose

# ── 4. Clone the repository ───────────────────────────────────────────
REPO_DIR="/opt/primetrade"
if [ -d "$REPO_DIR" ]; then
    cd "$REPO_DIR" && git pull
else
    git clone https://github.com/RupamGanguly46/Primetrade.ai.git "$REPO_DIR"
fi
cd "$REPO_DIR/backend"

# ── 5. Write environment file ─────────────────────────────────────────
# IMPORTANT: Replace every placeholder below with your actual values
# before pasting this script into EC2 User Data.
cat > /opt/primetrade/backend/.env.prod << 'ENVEOF'
GEMINI_API_KEY=REPLACE_WITH_YOUR_GEMINI_KEY
HUGGINGFACE_API_KEY=REPLACE_WITH_YOUR_HF_KEY
FIREBASE_CREDENTIALS_JSON=REPLACE_WITH_MINIFIED_JSON_OF_SERVICE_ACCOUNT
CORS_ORIGINS=REPLACE_WITH_YOUR_CLOUDFRONT_URL
MAX_UPLOAD_MB=100
CODE_EXEC_TIMEOUT=180
ENVEOF

chmod 600 /opt/primetrade/backend/.env.prod

# ── 6. Export env vars and start the container ────────────────────────
set -a
source /opt/primetrade/backend/.env.prod
set +a

cd /opt/primetrade/backend
docker-compose -f docker-compose.prod.yml up -d --build

# ── 7. Create systemd service for auto-restart on reboot ──────────────
cat > /etc/systemd/system/primetrade.service << 'SERVICEEOF'
[Unit]
Description=Primetrade.ai FastAPI Backend
After=docker.service
Requires=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/primetrade/backend
EnvironmentFile=/opt/primetrade/backend/.env.prod
ExecStart=/usr/local/bin/docker-compose -f docker-compose.prod.yml up -d
ExecStop=/usr/local/bin/docker-compose -f docker-compose.prod.yml down
TimeoutStartSec=300

[Install]
WantedBy=multi-user.target
SERVICEEOF

systemctl daemon-reload
systemctl enable primetrade

echo "=== [$(date)] Bootstrap complete! ==="
echo "Check container status: docker ps"
echo "Check logs: docker logs primetrade-api"
echo "Test health: curl http://localhost:8000/health"
