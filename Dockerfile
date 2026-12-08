# HACKFORGE CLI container.
# This image runs the orchestration CLI. It does not bundle a model or credentials.
# Mount the target project at /workspace and provide OpenCode credentials through
# the host environment or a mounted config.

FROM node:20-alpine

RUN addgroup -S hackforge && adduser -S hackforge -G hackforge

WORKDIR /app

COPY package.json ./
COPY bin ./bin
COPY src ./src
COPY templates ./templates
COPY scripts ./scripts
COPY .opencode ./.opencode
COPY opencode.jsonc AGENTS.md README.md LICENSE .env.example ./

USER hackforge

ENTRYPOINT ["node", "/app/bin/hackforge.mjs"]
CMD ["help"]
