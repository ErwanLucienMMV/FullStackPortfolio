FROM docker.io/library/node:26.14.0-bookworm-slim

RUN apt-get update && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN chown node:node /app
USER node

COPY --chown=node:node contracts /contracts
COPY --chown=node:node frontend/package.json frontend/package-lock.json ./
RUN npm ci && npm cache clean --force
COPY --chown=node:node frontend/ .

USER root
RUN rm -rf /usr/local/lib/node_modules/npm /opt/yarn-* \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/yarn /usr/local/bin/yarnpkg
USER node

ENV NG_CLI_ANALYTICS=false
EXPOSE 4200
CMD ["node", "node_modules/@angular/cli/bin/ng.js", "serve", "--host", "0.0.0.0", "--port", "4200", "--poll", "1000"]
