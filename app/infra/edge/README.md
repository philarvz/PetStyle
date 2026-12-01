# Edge infra (compartida entre los 3 proyectos del EC2)

Esto NO forma parte del deploy per-proyecto. Vive una sola vez en el EC2
porque es la capa de entrada para las 3 apps del integrador.

## Qué se despliega aquí

- `nginx` (contenedor): reverse-proxy único que termina HTTPS y enruta
  por subdominio DuckDNS a cada stack (petstyle-test, petstyle-prod y los
  otros 2 proyectos). Puertos expuestos al host: 80 y 443.
- `certbot` (contenedor): renueva los certs cada 12 h; comparte volumen
  con nginx.
- `mysql` (contenedor): instancia MySQL 8 única compartida por todos.
  Expone 3306 al host (cláusula [4] del integrador lo permite). Crea una
  BD por stack: `petstyle_test`, `petstyle_prod`, etc.

Todo corre en la red `edge-net` para que los stacks de cada proyecto
puedan hablarle a `petstyle-mysql` por su nombre de contenedor sin
necesidad de publicar puertos.

## Archivos

```
infra/edge/
├── docker-compose.yml       # nginx + certbot + mysql
├── nginx/
│   ├── nginx.conf           # entrada principal
│   └── conf.d/
│       ├── petstyle-test.conf   # vhost TLS para petstyle-test.duckdns.org
│       └── (los otros proyectos al mismo nivel)
└── certbot/                 # volumen de certs (se llena con certbot)
```

Los pasos para aplicarlo están en `DEPLOY_TEST.md` en la raíz del repo.
