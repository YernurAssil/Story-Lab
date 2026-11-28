# Production image for Ertegi Lab (API + built frontend in one container).
# Works on Render, Koyeb, Fly.io or any host that can run Docker.

FROM node:22-slim AS build
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm run build:app

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/artifacts/api-server/dist ./artifacts/api-server/dist
COPY --from=build /app/artifacts/ertegi-lab/dist/public ./artifacts/ertegi-lab/dist/public
# PORT is provided by the host (Render sets it automatically).
ENV PORT=8080
EXPOSE 8080
CMD ["node", "artifacts/api-server/dist/index.cjs"]
