FROM python:3.11-slim

WORKDIR /app

# System deps for matplotlib + scipy
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc g++ libpq-dev curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Create required runtime directories
RUN mkdir -p uploads static/graphs static/cleaned precomputed/graphs data

EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

# 1 worker is the right choice for t3.micro (1 GB RAM is the bottleneck, not CPU)
# t3.micro has burstable 2 vCPU but only 1 GB RAM — pandas/matplotlib are memory-hungry
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", \
     "--workers", "1", "--timeout-keep-alive", "75"]
