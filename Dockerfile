# syntax=docker/dockerfile:1
# Image de la webapp : le contenu est assemblé avec Node, puis servi par nginx (sans Node à l'exécution).
#
#   docker build -t advent-code .
#   docker run --rm -p 8080:8080 advent-code      → http://localhost:8080

# ---- 1. Construction : content/ → web/data/content.json, runner/ → web/runner/
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json ./
COPY scripts/ scripts/
COPY runner/ runner/
COPY content/ content/
COPY web/ web/
RUN node scripts/build-content.mjs \
 && node scripts/csp.mjs /app/csp.conf

# ---- 2. Exécution : nginx non root, fichiers en lecture seule
FROM nginxinc/nginx-unprivileged:1.27-alpine
LABEL org.opencontainers.image.title="advent-code" \
      org.opencontainers.image.description="Calendrier de l'Avent du Code : 24 exercices de programmation, JavaScript ou Python, dans le navigateur." \
      org.opencontainers.image.source="https://github.com/CassiaFa/advent-of-code"

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/headers.conf /etc/nginx/snippets/headers.conf
COPY --from=build /app/csp.conf /etc/nginx/snippets/csp.conf
COPY --from=build /app/web/ /usr/share/nginx/html/

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
