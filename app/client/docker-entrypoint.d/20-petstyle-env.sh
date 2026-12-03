#!/bin/sh
# Expone PETSTYLE_API_URL al SPA sin reconstruir la imagen (runtime config).
# Si la variable no esta seteada se deja "/api" como ruta relativa para que el
# nginx del host (o el proxy de Vite en dev) resuelva la llamada.
set -eu

TEMPLATE="/etc/petstyle/env.js.template"
TARGET="/usr/share/nginx/html/env.js"

: "${PETSTYLE_API_URL:=/api}"
export PETSTYLE_API_URL

echo "[petstyle] Writing ${TARGET} with API_URL=${PETSTYLE_API_URL}"
envsubst '${PETSTYLE_API_URL}' < "${TEMPLATE}" > "${TARGET}"
