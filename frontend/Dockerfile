# =============================================================================
# FRONTEND - Dockerfile
# Angular + Nginx
# =============================================================================

# -----------------------------------------------------------------------------
# FASE 1: BUILD
# Compilamos la aplicación Angular a archivos estáticos (HTML, CSS, JS)
# -----------------------------------------------------------------------------
FROM node:20-alpine AS builder

WORKDIR /app

# Copiamos primero solo el package.json para aprovechar la caché de Docker
COPY package*.json ./

# Instalamos dependencias
RUN npm install

# Copiamos el resto del código fuente Angular
COPY . .

# Compilamos Angular en modo producción
# El resultado son archivos estáticos en /app/dist/frontend/
RUN npm run build -- --configuration production


# -----------------------------------------------------------------------------
# FASE 2: PRODUCCIÓN
# Nginx sirve los archivos estáticos generados por Angular
# Es mucho más ligero y rápido que servir con Node.js
# -----------------------------------------------------------------------------
FROM nginx:alpine AS production

# Eliminamos la configuración por defecto de Nginx
RUN rm /etc/nginx/conf.d/default.conf

# Copiamos nuestra configuración personalizada de Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiamos los archivos compilados de Angular al directorio que sirve Nginx
COPY --from=builder /app/dist/frontend/browser /usr/share/nginx/html

# Puerto que expone Nginx
EXPOSE 4200

# Nginx arranca automáticamente
CMD ["nginx", "-g", "daemon off;"]
