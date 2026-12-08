> **Nota:** documento historico del primer despliegue de prueba. La guia vigente es [DEPLOY.md](DEPLOY.md).

# Deploy PetStyle · rama `test` en EC2 (integrador UTEZ)

Esta guía replica el patrón de `pmng`: **un solo clone del repo + un job de Jenkins con una credencial `.env`** y listo. Cada push a `test` reconstruye y relanza los contenedores.

> **Compañera:** necesitas acceso SSH al EC2 y a Jenkins para los pasos marcados **🧠 EC2**. Lo marcado **🤖 EXT** es apto para que tu extensión del navegador lo automatice (descargas, comandos).

---

## 0 · ¿Qué queda deployado?

Dos contenedores por proyecto (mismo patrón que pmng):

| Contenedor | Imagen | Puerto host | Rol |
|---|---|---|---|
| `petstyle-servicios` | `backend:v1.0` | `8089:8080` | Spring Boot API |
| `petstyle-cliente` | `frontend:v1.0` | `5173:80` | SPA (nginx estático) |

Más dos piezas **compartidas y una sola vez por EC2**:
- `petstyle-mysql` (contenedor MySQL 8 en la red `petstyle-net`).
- `nginx` del host (nativo o contenedor) que termina HTTPS y proxea a `127.0.0.1:5173` (SPA) y `127.0.0.1:8089` (API).

> **Cláusula [4] del integrador:** los `ports:` del compose exponen 8089/5173 **al host**, no a internet. El Security Group del EC2 **no** debe abrir esos puertos; solo 22, 80, 443, 8080 (Jenkins) y 3306.

---

## 1 · Setup del EC2 (una sola vez, sirve para los 3 proyectos)

### 1.1 Docker + Jenkins + nginx + git

**🤖 EXT · 🧠 EC2** · en Ubuntu 22.04+:

```bash
sudo apt update
sudo apt install -y ca-certificates curl gnupg git nginx
# Docker
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
sudo usermod -aG docker $USER && newgrp docker
# Jenkins (contenedor, para que viva con los otros apps)
docker volume create jenkins_home
docker run -d --name jenkins --restart unless-stopped -p 8080:8080 \
  -v jenkins_home:/var/jenkins_home \
  -v /var/run/docker.sock:/var/run/docker.sock \
  jenkins/jenkins:lts
docker exec -u 0 jenkins bash -lc "curl -fsSL https://get.docker.com/ | sh"
# Certbot
sudo apt install -y certbot python3-certbot-nginx
```

### 1.2 Redes y MySQL compartido

Cada proyecto tiene su propia red externa (igual que `pmng-net`). MySQL vive en la red de PetStyle:

```bash
docker network create petstyle-net
docker run -d --name petstyle-mysql --restart unless-stopped \
  --network petstyle-net \
  -e MYSQL_ROOT_PASSWORD='<ROOT_PASSWORD_FUERTE>' \
  -e MYSQL_DATABASE=petstyle \
  -p 3306:3306 \
  mysql:8.0 \
  --character-set-server=utf8mb4 --collation-server=utf8mb4_0900_ai_ci
```

> Los otros 2 proyectos tendrán sus propias redes (`proyecto2-net`, `proyecto3-net`) y pueden reutilizar este `petstyle-mysql` creando sus propias BDs con `CREATE DATABASE`. En ese caso conecta el contenedor MySQL a sus redes también:
> `docker network connect proyecto2-net petstyle-mysql`

### 1.3 DuckDNS

**🧠 TÚ** · en <https://www.duckdns.org/>:
1. Login con GitHub.
2. Crea los subdominios de los 3 proyectos (`petstyle-test`, `proyecto2-test`, `proyecto3-test`).
3. Asigna la IP pública del EC2 en cada uno.

### 1.4 Security Group AWS

**🧠 TÚ** · Inbound rules del Security Group:

| Puerto | Fuente | Para qué |
|---|---|---|
| 22 | Mi IP | SSH |
| 80 | 0.0.0.0/0 | HTTP (certbot + redirect) |
| 443 | 0.0.0.0/0 | HTTPS |
| 8080 | 0.0.0.0/0 | Jenkins (webhook de GitHub) |
| 3306 | Mi IP | MySQL admin |

Nada más. Los puertos 8089 y 5173 (donde están los contenedores) **NO se abren**.

### 1.5 nginx del host + HTTPS

**🤖 EXT · 🧠 EC2** · reemplaza `<TU>` por tu subdominio DuckDNS:

```bash
sudo tee /etc/nginx/sites-available/petstyle-test.<TU>.duckdns.org <<'EOF'
server {
    listen 80;
    server_name petstyle-test.<TU>.duckdns.org;

    location /api {
        proxy_pass         http://127.0.0.1:8089;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
    }

    location / {
        proxy_pass         http://127.0.0.1:5173;
        proxy_set_header   Host              $host;
        proxy_set_header   X-Real-IP         $remote_addr;
        proxy_set_header   X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
    }
}
EOF

sudo ln -s /etc/nginx/sites-available/petstyle-test.<TU>.duckdns.org /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# HTTPS automático (certbot edita el vhost y añade cert)
sudo certbot --nginx -d petstyle-test.<TU>.duckdns.org --agree-tos --email <TU_CORREO>
```

---

## 2 · Jenkins credential y job para PetStyle (test)

### 2.1 Acceso inicial

**🧠 TÚ** · toma la clave inicial y accede a Jenkins:

```bash
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

Abre `http://<IP-EC2>:8080`, pega la clave, instala *suggested plugins*.

### 2.2 Credential `petstyle_env` (Secret file)

**🧠 TÚ** · *Manage Jenkins* → *Credentials* → System → Global → *Add credentials*:

- Kind: **Secret file**
- ID: `petstyle_env`
- File: sube un `.env` con el siguiente contenido (basado en `.env.example`):

```env
ENV_SERVER_PORT=8080
ENV_DB_HOST=petstyle-mysql
ENV_DB_PORT=3306
ENV_DB_NAME=petstyle
ENV_DB_USER=root
ENV_DB_PASS=<ROOT_PASSWORD_FUERTE>
ENV_SPRING_PROFILE=prod
ENV_JWT_SECRET=<openssl rand -base64 48>
ENV_JWT_EXPIRATION_MS=900000
ENV_JWT_REFRESH_EXPIRATION_MS=604800000
ENV_CORS_ALLOWED_ORIGINS=https://petstyle-test.<TU>.duckdns.org
ENV_CLIENT_API_URL=https://petstyle-test.<TU>.duckdns.org/api
```

### 2.3 Pipeline job

**🧠 TÚ** · *New Item* → *Pipeline* con nombre `petstyle-test`:

- **Build Triggers** → ✔ *GitHub hook trigger for GITScm polling*
- **Pipeline** →
  - Definition: *Pipeline script from SCM*
  - SCM: Git
  - Repository URL: `https://github.com/philarvz/PetStyle.git`
  - Credentials: añade un PAT de GitHub si el repo es privado
  - Branch Specifier: `*/test`
  - Script Path: `app/Jenkinsfile`

Guarda.

### 2.4 Webhook de GitHub

**🧠 TÚ** · GitHub → repo PetStyle → *Settings* → *Webhooks* → *Add webhook*:

- Payload URL: `http://<IP-EC2>:8080/github-webhook/`
- Content type: `application/json`
- Events: *Just the push event*

---

## 3 · Primer despliegue

**🧠 TÚ** · en tu laptop:

```bash
# Promueve develop -> test
git checkout test
git pull
git merge --no-ff develop
git push
```

El webhook dispara el job `petstyle-test`. En Blue Ocean o *Build History* verás los 4 stages de pmng:

1. Detener servicios
2. Eliminar imágenes
3. Construir proyecto
4. Levantar servicios

### Verifica desde dentro del EC2

```bash
docker ps --format "table {{.Names}}\t{{.Status}}" | grep -E "petstyle|jenkins"
# Deberías ver:
#   jenkins              Up 1 hour
#   petstyle-mysql       Up 1 hour
#   petstyle-servicios   Up 30 seconds
#   petstyle-cliente     Up 30 seconds

curl -s http://localhost:8089/api/health
```

### Verifica desde afuera

**🤖 EXT · 🧠 TÚ**:

```bash
curl -I https://petstyle-test.<TU>.duckdns.org/
curl -s https://petstyle-test.<TU>.duckdns.org/api/health
```

Entra con el browser: `https://petstyle-test.<TU>.duckdns.org/` → login con `admin@petstyle.mx` / `admin123`.

---

## 4 · Cómo agregar los otros 2 proyectos

1. Clonar el repo del proyecto 2 en el EC2.
2. Crear su red: `docker network create proyecto2-net`.
3. Si usa el mismo MySQL compartido: `docker network connect proyecto2-net petstyle-mysql` y crear la BD.
4. Crear credential `proyecto2_env` en Jenkins y un job `proyecto2-test` igual que §2.
5. Añadir vhost nginx para su subdominio + certbot.
6. El Jenkinsfile del proyecto 2 necesita `COMPOSE_PROJECT_NAME=proyecto2`, `credentials('proyecto2_env')` y puertos únicos en el host (p. ej. 8090 y 5174 en su docker-compose) para no chocar con PetStyle.

---

## 5 · Troubleshooting

| Síntoma | Causa | Fix |
|---|---|---|
| Pipeline falla en `Construir proyecto` con OOM | Instancia muy chica | t3.small mínimo, o `MAVEN_OPTS=-Xmx512m` |
| `502 Bad Gateway` al entrar al dominio | contenedores no arriba o nginx mal configurado | `docker ps` y `sudo nginx -t` |
| MySQL rechaza conexión | `petstyle-mysql` no está en `petstyle-net` | `docker network connect petstyle-net petstyle-mysql` |
| Login OK pero `/api/services` responde 403 | JWT expiró (15 min) | Vuelve a loguear |
| Certbot falla | Security Group no abre 80 o el DNS no resuelve | Revisa §1.3 y §1.4 |

---

## 6 · Estructura del repo (para la compañera)

```
PetStyle/
└── app/
    ├── Jenkinsfile          ← pipeline (4 stages estilo pmng)
    ├── docker-compose.yml   ← servicios `petstyle-api` / `petstyle-front` (imagenes `petstyle-backend` / `petstyle-frontend`)
    ├── .env.example         ← plantilla de vars (NO copies a .env en el repo)
    ├── DEPLOY_TEST.md       ← este archivo
    ├── README.md
    ├── client/              ← SPA React + Vite
    │   ├── Dockerfile
    │   └── ...
    └── service/             ← API Spring Boot
        ├── Dockerfile
        └── petstyle/
            └── ...
```

Script Path en Jenkins = `app/Jenkinsfile`. El resto (building context, env vars) sale del Jenkinsfile y de la credential.
