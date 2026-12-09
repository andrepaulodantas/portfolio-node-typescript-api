#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js 20+ e npm são necessários."
  exit 1
fi

NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Node.js 20 ou superior é necessário. Versão atual: $(node -v)"
  exit 1
fi

if [ ! -f api/.env ]; then
  cp .env.example api/.env
  echo "api/.env criado a partir de .env.example"
fi

if [ ! -f web/.env.local ]; then
  printf 'NEXT_PUBLIC_API_URL=http://localhost:3001\n' > web/.env.local
  echo "web/.env.local criado"
fi

if [ ! -d node_modules ]; then
  npm ci
fi

npm run prisma:generate -w api
npm run db:setup -w api

API_PID=""
WEB_PID=""

cleanup() {
  local pid
  for pid in "$API_PID" "$WEB_PID"; do
    if [ -n "$pid" ]; then
      pkill -TERM -P "$pid" 2>/dev/null || true
      kill -TERM "$pid" 2>/dev/null || true
    fi
  done
}

trap cleanup EXIT INT TERM

npm run dev -w api &
API_PID=$!
npm run dev -w web &
WEB_PID=$!

echo
echo "API   http://localhost:3001"
echo "Docs  http://localhost:3001/docs"
echo "Web   http://localhost:3000"
echo

wait
