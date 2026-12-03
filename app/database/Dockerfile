# Imagen de base de datos de PetStyle (MySQL 8)
# Las BDs, usuarios y contraseñas llegan por variables de entorno (.env desde Jenkins).
FROM mysql:8.0

# Ajustes de charset y de memoria para una EC2 pequeña
COPY conf/petstyle.cnf /etc/mysql/conf.d/petstyle.cnf

EXPOSE 3306
