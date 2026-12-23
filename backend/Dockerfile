# Build the application.
FROM maven:3.9.9-eclipse-temurin-21 AS build

WORKDIR /workspace
COPY pom.xml .
COPY src ./src
RUN mvn -B clean package

# Run the packaged application on a smaller JRE image.
FROM eclipse-temurin:21-jre

WORKDIR /app
COPY --from=build /workspace/target/fluxion-rate-limiter-1.0.0.jar app.jar

EXPOSE 8081

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
