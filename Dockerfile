FROM node:24-bookworm-slim
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY dist/ /app/dist/
ENV SERVE_FRONTEND=true
USER node
EXPOSE 5050
CMD ["npm","start"]
