FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

# The alpine image includes wget, which the compose healthcheck uses.
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN adduser -D app
USER app
COPY --from=build /src/target/app.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]
