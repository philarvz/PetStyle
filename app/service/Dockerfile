# ================= Etapa 1: build =================
FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /app

# cache de dependencias
COPY petstyle/pom.xml .
RUN mvn dependency:go-offline -B

COPY petstyle/src ./src

RUN mvn clean package -DskipTests

# ================= Etapa 2: runtime =================
FROM eclipse-temurin:21-jre-jammy

WORKDIR /app

COPY --from=build /app/target/*.jar /app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app.jar"]
