FROM python:3.11-slim

WORKDIR /app

# Install build dependencies for sqlite/C extensions
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    build-essential \
    sqlite3 \
    libsqlite3-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8080

CMD ["sh", "-c", "gunicorn -w 4 -b 0.0.0.0:${PORT:-8080} flask_app:app"]
