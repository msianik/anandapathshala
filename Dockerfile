# Google Cloud Run Dockerfile for Anando Pathshala (API + optional SPA)
FROM node:22-slim

WORKDIR /app

# Copy dependency manifests
COPY package.json ./

# Install production + tsx runtime dependencies
RUN npm install --no-audit --no-fund

# Copy application source
COPY . .

# Build frontend bundle so standalone Cloud Run & Firebase Hosting both work
RUN npm run build

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["npx", "tsx", "server.ts"]
