FROM node:22-bookworm-slim
WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY api/package.json api/package.json
COPY web/package.json web/package.json
RUN npm ci

COPY . .
RUN npx prisma generate --schema api/prisma/schema.prisma \
  && npm run build -w api \
  && chown -R node:node /app

ENV NODE_ENV=production
ENV PORT=3001
ENV DATABASE_URL=file:./dev.db
ENV JWT_SECRET=troque-esta-chave-em-producao-32b
ENV JWT_EXPIRES_IN=8h
ENV CORS_ORIGIN=http://localhost:3000
ENV SEED_ON_START=true
ENV LOG_LEVEL=info

USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=25s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3001)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["sh", "-c", "npx prisma migrate deploy --schema api/prisma/schema.prisma && node api/dist/server.js"]
