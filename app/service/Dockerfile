# ================= Etapa 1: build =================
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
# cache de dependencias
COPY petstyle/pom.xml .
RUN mvn dependency:go-offline -B -q
COPY petstyle/src ./src
# Las pruebas corren en el pipeline contra la BD del ambiente (stage "Pruebas")
RUN mvn clean package -DskipTests -B -q

# ================= Etapa 2: runtime =================
FROM eclipse-temurin:21-jre-alpine AS runtime
RUN addgroup -S petstyle && adduser -S -G petstyle -H petstyle
WORKDIR /app
COPY --from=build --chown=petstyle:petstyle /app/target/*.jar /app/app.jar
USER petstyle
EXPOSE 8080
ENV JAVA_OPTS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k"
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
