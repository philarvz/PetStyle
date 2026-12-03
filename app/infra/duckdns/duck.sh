#!/bin/sh
# Actualiza un subdominio de DuckDNS con la IP publica actual de la maquina.
# Instalacion (el token y el dominio NUNCA se versionan):
#   mkdir -p ~/duckdns && cp app/infra/duckdns/duck.sh ~/duckdns/ && chmod 700 ~/duckdns ~/duckdns/duck.sh
#   echo 'midominio' > ~/duckdns/.domain        # solo el subdominio, sin .duckdns.org
#   (pega el token)    > ~/duckdns/.token  && chmod 600 ~/duckdns/.token
#   cron:  */5 * * * * ~/duckdns/duck.sh >/dev/null 2>&1
# Tambien acepta DUCKDNS_DOMAIN y DUCKDNS_TOKEN como variables de entorno.
DIR="$(cd "$(dirname "$0")" && pwd)"
DOMAIN="${DUCKDNS_DOMAIN:-$(cat "$DIR/.domain" 2>/dev/null)}"
TOKEN="${DUCKDNS_TOKEN:-$(cat "$DIR/.token" 2>/dev/null)}"
if [ -z "$DOMAIN" ] || [ -z "$TOKEN" ]; then
  echo "Falta el dominio (.domain / DUCKDNS_DOMAIN) o el token (.token / DUCKDNS_TOKEN)" >&2
  exit 1
fi
echo url="https://www.duckdns.org/update?domains=${DOMAIN}&token=${TOKEN}&ip=" \
  | curl -s -k -o "$DIR/duck.log" -K -
