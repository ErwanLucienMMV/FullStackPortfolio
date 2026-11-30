FROM node:26.13.1-bookworm-slim

WORKDIR /app
RUN chown node:node /app
USER node

COPY --chown=node:node contracts /contracts
COPY --chown=node:node frontend/package.json frontend/package-lock.json ./
RUN npm ci && npm cache clean --force
COPY --chown=node:node frontend/ .

ENV NG_CLI_ANALYTICS=false
EXPOSE 4200
CMD ["npm", "start", "--", "--host", "0.0.0.0", "--port", "4200", "--poll", "1000"]
