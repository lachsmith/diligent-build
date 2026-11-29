FROM node:22-slim

WORKDIR /app
ENV NODE_ENV=production
ENV DB_PATH=/data/app.db

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .

EXPOSE 8080
CMD ["node", "server.js"]
