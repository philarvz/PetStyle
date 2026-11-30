# ================= Etapa 1: build =================
FROM node:24-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Build args -> variables de Vite expuestas al cliente
ARG VITE_API_URL
ARG VITE_WS_URL
ARG VITE_REALTIME_MODE
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_WS_URL=$VITE_WS_URL
ENV VITE_REALTIME_MODE=$VITE_REALTIME_MODE

RUN npm run build


# ================= Etapa 2: runtime =================
FROM nginx:alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
