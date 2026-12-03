#!/bin/sh
# Actualiza pet-eco.duckdns.org con la IP publica actual de la EC2.
# Instalado en ~/duckdns/duck.sh; el token vive SOLO en ~/duckdns/.token (chmod 600), nunca en el repo.
# cron (usuario ubuntu):  */5 * * * * ~/duckdns/duck.sh >/dev/null 2>&1
DIR="$(dirname "$0")"
TOKEN="$(cat "$DIR/.token")"
echo url="https://www.duckdns.org/update?domains=pet-eco&token=${TOKEN}&ip=" \
  | curl -s -k -o "$DIR/duck.log" -K -
