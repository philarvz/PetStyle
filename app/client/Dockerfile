# ================= Etapa 1: build =================
FROM node:24-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# La API base URL se inyecta en runtime (ver 20-petstyle-env.sh en la etapa
# runtime). En cambio, el prefijo de ruta publica (base) de Vite es build-time:
# se incrusta en los imports del bundle, por eso sigue siendo build-arg.
ARG VITE_BASE_PATH=/
ENV VITE_BASE_PATH=$VITE_BASE_PATH

RUN npm run build


# ================= Etapa 2: runtime =================
FROM nginx:alpine AS runtime

# envsubst (paquete gettext) es la unica dependencia extra del entrypoint
# de runtime config.
RUN apk add --no-cache gettext

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

# Template + script de runtime config (nginx:alpine ejecuta cualquier .sh en
# /docker-entrypoint.d antes de arrancar nginx).
COPY env.js.template /etc/petstyle/env.js.template
COPY docker-entrypoint.d/20-petstyle-env.sh /docker-entrypoint.d/20-petstyle-env.sh
RUN chmod +x /docker-entrypoint.d/20-petstyle-env.sh

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
