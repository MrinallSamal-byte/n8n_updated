FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
ENV N8N_BASE_URL=
ENV PROGRESS_POLL_MS=2200
ENV REQUEST_TIMEOUT_MS=90000

COPY --chown=node:node server.js ./server.js
COPY --chown=node:node public ./public
COPY --chown=node:node "ShramSaathi AI Caseworker for Unorganised Workers in India.json" "./ShramSaathi AI Caseworker for Unorganised Workers in India.json"

USER node

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/status" >/dev/null 2>&1 || exit 1

CMD ["node", "server.js"]
