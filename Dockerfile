FROM node:22-bookworm-slim AS build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
COPY contracts/contract-address.json /app/contracts/contract-address.json
COPY server/utils/reportMessage.mjs /app/server/utils/reportMessage.mjs
RUN npm run build

FROM node:22-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/app.js server/config.js server/server.js ./
COPY server/middleware/ ./middleware/
COPY server/models/ ./models/
COPY server/routes/ ./routes/
COPY server/utils/ ./utils/
COPY --from=build /app/client/dist /app/client/dist
USER node
EXPOSE 5000
CMD ["node", "server.js"]
