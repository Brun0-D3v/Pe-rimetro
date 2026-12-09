# Etapa 1: compila o JAR com o Maven Wrapper (Java 21, igual ao pom.xml).
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

COPY mvnw pom.xml ./
COPY .mvn .mvn
# Garante fim de linha LF no script, mesmo que o checkout tenha vindo do Windows.
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw
# Baixa as dependências numa camada própria, para o cache valer entre deploys.
RUN ./mvnw -B -q dependency:go-offline

COPY src src
RUN ./mvnw -B -q -DskipTests package && mv target/*.jar app.jar

# Etapa 2: imagem final só com o JRE e o JAR.
FROM eclipse-temurin:21-jre
WORKDIR /app

RUN useradd --system --create-home app && mkdir -p /data/uploads && chown -R app /data
COPY --from=build /app/app.jar app.jar

# Fotos enviadas pelos usuários: em produção, monte um volume persistente neste caminho.
ENV UPLOAD_DIR=/data/uploads
USER app
EXPOSE 8080

# A porta vem da variável PORT (Railway define); o application.yml cai em 8080 sem ela.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
