# Deploy PetStyle · rama `test` en EC2 (integrador UTEZ)

**Cumple los criterios del PDF** `Criterios de evaluación - Proyecto Integrador.pdf`:
- Solo 4 puertos expuestos al host: `22` (SSH), `80` (HTTP), `443` (HTTPS), `8080` (Jenkins), `3306` (MySQL compartido).
- 3 proyectos comparten el mismo EC2 usando la red docker `edge-net` + un nginx reverse-proxy único.
- CI/CD por rama (test, prod) con webhook de GitHub a Jenkins.
- Variables sensibles como *credentials* de Jenkins, nunca en el repo.
- MySQL único en `3306` (cláusula [4]).
- HTTPS vía Let's Encrypt (certbot) sobre un subdominio DuckDNS.

Este runbook está pensado para que lo pases a tu extensión del navegador y descargue/abra todo lo necesario. Donde dice **🧠 TÚ** te toca hacerlo a mano (credenciales, tokens). Donde dice **🤖 EXT** la extensión puede automatizarlo (descargar instalador, abrir URL, copiar comando).

> **Supuesto:** reutilizamos tu EC2 actual de clases porque ya tiene algo de infra (nginx host, Docker, etc.). El runbook es idempotente: si algo ya existe lo deja igual, si falta lo instala.

---

## 0 · Precheck — ¿qué tiene ya tu EC2?

**🧠 TÚ** · ejecuta en el EC2:

```bash
# Herramientas base
docker --version        || echo "FALTA docker"
docker compose version  || echo "FALTA compose plugin"
git --version           || echo "FALTA git"
java -version 2>&1      || echo "falta java (opcional si Jenkins corre en contenedor)"

# Jenkins
sudo systemctl status jenkins --no-pager 2>/dev/null | head -5 || echo "FALTA jenkins"

# nginx host (si ya tienes uno, lo apagamos: lo reemplaza el del contenedor edge)
sudo systemctl status nginx --no-pager 2>/dev/null | head -3 || echo "no hay nginx host"

# Puertos abiertos en el Security Group
curl -s http://169.254.169.254/latest/meta-data/security-groups 2>/dev/null
```

Si **cualquier** item diga `FALTA`, continúa con los pasos de instalación de abajo. Si todo está OK, salta a §2.

---

## 1 · Infra base (si falta) — una sola vez por EC2

### 1.1 Docker + compose plugin

**🤖 EXT · 🧠 TÚ** · comandos en el EC2 (Ubuntu):

```bash
sudo apt update
sudo apt install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER
newgrp docker
```

### 1.2 Jenkins (LTS) como contenedor en la misma red `edge-net`

Montamos Jenkins como contenedor para que entre al mismo `edge-net` y pueda disparar `docker compose` del host (bind-mount del socket).

**🤖 EXT · 🧠 TÚ**:

```bash
docker network create edge-net || true

mkdir -p ~/jenkins_home
docker run -d \
  --name jenkins \
  --restart unless-stopped \
  --network edge-net \
  -p 8080:8080 \
  -v jenkins_home:/var/jenkins_home \
  -v /var/run/docker.sock:/var/run/docker.sock \
  jenkins/jenkins:lts
# Instala docker CLI DENTRO del contenedor de Jenkins:
docker exec -u 0 jenkins bash -lc "curl -fsSL https://get.docker.com/ | sh"
```

**🧠 TÚ** · toma la clave inicial:

```bash
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

Entra a `http://<IP-EC2>:8080`, pégala, instala *suggested plugins* + estos adicionales:
- Pipeline
- Git / GitHub
- Docker Pipeline
- Credentials Binding
- Multibranch Pipeline

### 1.3 Clona el repo en la EC2 (para probar rápido desde consola)

**🤖 EXT · 🧠 TÚ**:

```bash
cd ~
git clone https://github.com/philarvz/PetStyle.git
cd PetStyle/app
```

---

## 2 · Infra edge (nginx + mysql + certbot) — una sola vez

### 2.1 Subdominio DuckDNS

**🧠 TÚ**:

1. Entra a <https://www.duckdns.org/> → *Sign in with GitHub* (o cualquiera).
2. Crea el subdominio `petstyle-test` (y los que uses para los otros 2 proyectos).
3. Pon la IP pública de tu EC2 en el campo `current ip` y clic *update ip*.
4. Copia tu **DuckDNS token** (lo vas a necesitar para certbot).

Verifica resolución:

```bash
dig +short petstyle-test.<TU>.duckdns.org   # debe devolver la IP del EC2
```

### 2.2 Security Group

**🧠 TÚ** · en consola AWS, Security Group del EC2, Inbound rules, deja **solo** esto:

| Puerto | Protocolo | Fuente | Para qué |
|---|---|---|---|
| 22 | TCP | Mi IP | SSH |
| 80 | TCP | 0.0.0.0/0 | HTTP (certbot + redirect) |
| 443 | TCP | 0.0.0.0/0 | HTTPS |
| 8080 | TCP | Mi IP | Jenkins (o abre si quieres el webhook público) |
| 3306 | TCP | Mi IP | MySQL admin |

Borra cualquier otro puerto (5173, 8089, 5432, etc.).

### 2.3 Arrancar edge (nginx + certbot + mysql)

**🤖 EXT · 🧠 TÚ**:

```bash
cd ~/PetStyle/app/infra/edge
cp .env.example .env
# Edita .env con passwords FUERTES:
#   EDGE_MYSQL_ROOT_PASSWORD=$(openssl rand -base64 20)
#   EDGE_MYSQL_PASSWORD=$(openssl rand -base64 20)
nano .env

# Reemplaza "CAMBIAME" en el vhost por tu subdominio real:
sed -i "s/CAMBIAME/<TU>/g" nginx/conf.d/petstyle-test.conf

# Primera subida (certbot aún no tiene certs → comenta los dos 'ssl_certificate*'
# del vhost para que nginx arranque. Después de emitir el cert los descomentas).
docker compose --env-file .env up -d
```

### 2.4 Emitir el certificado Let's Encrypt

**🤖 EXT · 🧠 TÚ** (solo la primera vez, lo renueva solo después):

```bash
# dry-run para no gastar cuota
docker compose run --rm certbot certonly \
  --webroot -w /var/www/certbot \
  -d petstyle-test.<TU>.duckdns.org \
  --email tu-correo@utez.edu.mx --agree-tos --no-eff-email --dry-run

# De verdad:
docker compose run --rm certbot certonly \
  --webroot -w /var/www/certbot \
  -d petstyle-test.<TU>.duckdns.org \
  --email tu-correo@utez.edu.mx --agree-tos --no-eff-email

# Descomenta las líneas 'ssl_certificate*' del vhost y recarga:
docker compose exec nginx nginx -s reload
```

### 2.5 Crea la BD `petstyle_test`

**🤖 EXT · 🧠 TÚ**:

```bash
docker exec -it petstyle-mysql mysql -uroot -p<ROOT_PASSWORD> -e "
  CREATE DATABASE IF NOT EXISTS petstyle_test
    CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
  CREATE USER IF NOT EXISTS 'petstyle'@'%' IDENTIFIED BY '<USER_PASSWORD>';
  GRANT ALL PRIVILEGES ON petstyle_test.* TO 'petstyle'@'%';
  FLUSH PRIVILEGES;
"
```

---

## 3 · Jenkins credentials y pipeline

### 3.1 Credentials en Jenkins

**🧠 TÚ** · Jenkins → *Manage Jenkins* → *Credentials* → System → Global → *Add*:

| Kind | ID | Contenido |
|---|---|---|
| Username with password | `github_pat_philarv` | user: `philarvz` · pass: Personal Access Token con scope `repo` |
| Secret file | `petstyle_env_test` | Sube un `.env` con las vars de la rama test (ver plantilla abajo) |

Plantilla del `.env` para `petstyle_env_test`:

```env
ENV_IMAGE_TAG=test
ENV_DB_HOST=petstyle-mysql
ENV_DB_PORT=3306
ENV_DB_NAME=petstyle_test
ENV_DB_USER=petstyle
ENV_DB_PASS=<USER_PASSWORD>
ENV_SERVER_PORT=8080
ENV_SPRING_PROFILE=prod
ENV_JWT_SECRET=<openssl rand -base64 48>
ENV_JWT_EXPIRATION_MS=900000
ENV_JWT_REFRESH_EXPIRATION_MS=604800000
ENV_CORS_ALLOWED_ORIGINS=https://petstyle-test.<TU>.duckdns.org
ENV_CLIENT_API_URL=/api
```

### 3.2 Multibranch Pipeline

**🧠 TÚ** · Jenkins → *New Item* → *Multibranch Pipeline* `PetStyle`:
- Branch source: GitHub, usa `github_pat_philarv`, repo `philarvz/PetStyle`.
- Behaviors: Discover branches, Filter by name → incluye `test` y `prod`.
- Build Configuration: Script Path = `app/Jenkinsfile` (porque el repo es monorepo con `app/` adentro).
- Scan Multibranch Pipeline Triggers → *Periodically if not otherwise run*: 1 minuto (backup del webhook).

Guarda y corre un *Scan Multibranch Pipeline Now* para que Jenkins detecte la rama `test`.

### 3.3 Webhook de GitHub

**🧠 TÚ** · GitHub → repo PetStyle → *Settings* → *Webhooks* → *Add webhook*:
- Payload URL: `http://<IP-EC2>:8080/github-webhook/`
- Content type: `application/json`
- Events: *Just the push event*
- Active: ✔

Haz un push dummy a `test` para probar: Jenkins debería arrancar la build.

---

## 4 · Primer deploy a `test`

### 4.1 Promueve develop → test

**🧠 TÚ**:

```bash
# En tu laptop (no en el EC2)
cd ~/Documents/utez/10mo/gestion-procesos-desarrollo/PetStyle/app
git checkout test
git pull
git merge --no-ff develop
git push
```

Jenkins debería dispararse solo por el webhook. Mira *Blue Ocean* o *Build History*.

### 4.2 Verifica el deploy

**🧠 TÚ**:

```bash
# En el EC2
docker ps --format "table {{.Names}}\t{{.Status}}" | grep petstyle

# Deberías ver:
#   petstyle-backend-test  Up 20 seconds
#   petstyle-frontend-test  Up 20 seconds
#   petstyle-mysql     Up 1 hour (healthy)
#   edge-nginx         Up 1 hour
#   edge-certbot       Up 1 hour

# Smoke directo al contenedor:
docker exec petstyle-backend-test curl -fs http://localhost:8080/api/health
```

### 4.3 Verifica desde afuera

**🤖 EXT · 🧠 TÚ** · desde tu laptop:

```bash
curl -I https://petstyle-test.<TU>.duckdns.org/
curl -s https://petstyle-test.<TU>.duckdns.org/api/health
```

Entra con tu navegador: `https://petstyle-test.<TU>.duckdns.org/` → login con `admin@petstyle.mx` / `admin123`.

**🚨 Importante:** una vez logueado, **cambia el password del admin** con un `UPDATE` directo (lo vamos a cablear en próximas features).

---

## 5 · Qué falta para los otros 2 proyectos

Cuando tengas los otros 2:
1. Agrega `infra/edge/nginx/conf.d/<proyecto>-test.conf` en este repo PetStyle (o en el repo de edge si lo separas), con el mismo patrón.
2. Cada proyecto necesita su propio `.env` como credential de Jenkins (`<proyecto>_env_test`).
3. Cada proyecto se une a `edge-net` en su `docker-compose.yml` y no publica puertos.
4. Agrega el subdominio DuckDNS y emite su cert igual que en §2.4.

El MySQL compartido (`petstyle-mysql`) se puede usar para todos, cada uno con su BD. Solo crea las BDs cuando montes cada proyecto.

---

## 6 · Troubleshooting rápido

| Síntoma | Causa | Fix |
|---|---|---|
| Jenkins build timeout en `docker compose build` | Instancia chica (t2.micro) | Sube a t3.small o más; Spring Boot build necesita ~1GB RAM |
| `502 Bad Gateway` al entrar al dominio | El contenedor `petstyle-frontend-test` no está arriba o no está en `edge-net` | `docker network inspect edge-net` y verifica que esté el contenedor |
| `certbot` falla con `Connection refused` | El Security Group no abre 80 | Revisa §2.2 |
| MySQL no acepta conexión del api | `petstyle-mysql` no está en `edge-net` o el user no tiene permisos | `docker network connect edge-net petstyle-mysql` y re-aplica GRANT |
| Login responde pero `/api/services` devuelve 403 | JWT expiró (15 min) | Vuelve a loguear |

---

## 7 · Resumen de puertos finales (cumple [4])

| Puerto | Contenedor expuesto | Uso |
|---|---|---|
| 22 | — (SSH host) | Admin |
| 80 | `edge-nginx` | HTTP (→ redirect 443 + certbot challenge) |
| 443 | `edge-nginx` | HTTPS (reverse proxy a TODOS los stacks) |
| 8080 | `jenkins` | CI/CD |
| 3306 | `petstyle-mysql` | BD compartida |
| **ninguno más** | | Los apis y spas NO publican puertos |

---

**Siguiente paso:** cuando mergees a `test` y la build pase, mándame screenshot de Blue Ocean y el `https://.../api/health` respondiendo.
