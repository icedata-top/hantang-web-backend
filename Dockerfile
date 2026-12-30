FROM maven:3.9.16-eclipse-temurin-21 AS build

WORKDIR /workspace
COPY pom.xml ./
COPY src ./src
COPY frontend/src/constants/vocal/vocal-search-info.json ./frontend/src/constants/vocal/vocal-search-info.json
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21.0.13.1_2-jre

WORKDIR /app
COPY --from=build /workspace/target/hantang-web-backend-1.0-SNAPSHOT.jar /app/app.jar

EXPOSE 8080
ENTRYPOINT ["sh", "-c", "test -f /app/config.secret.properties || { echo 'Missing /app/config.secret.properties. Mount the runtime DB config file into /app/config.secret.properties.' >&2; exit 1; }; exec java -jar /app/app.jar"]
