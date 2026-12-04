FROM node:24-alpine

WORKDIR /app

# Install production dependencies only (uses Node built-in node:sqlite)
COPY package*.json ./
RUN npm install --omit=dev

# Copy application source
COPY banner.js ./
COPY server.js ./
COPY src ./src
COPY public ./public

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["node", "--disable-warning=ExperimentalWarning", "server.js"]
