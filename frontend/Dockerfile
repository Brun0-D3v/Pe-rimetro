# Etapa 1: gera os arquivos estáticos. O Vite grava VITE_API_URL no código, então ela
# precisa existir no momento do build (no Railway, variáveis do serviço chegam como ARG).
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# Etapa 2: nginx servindo a pasta dist, com reescrita para index.html (rotas do React Router).
FROM nginx:1.27-alpine
# O nginx substitui ${PORT} neste modelo ao iniciar; sem a variável, usa 80.
ENV PORT=80
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
