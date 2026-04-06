# =============================================================================
# BACKEND - Dockerfile (modo desarrollo)
# Usa ts-node-dev para ejecutar TypeScript directamente
# sin necesidad de compilar a dist/
# =============================================================================

FROM node:20-alpine

WORKDIR /app

# Copiamos package.json e instalamos dependencias
COPY package*.json ./
RUN npm install

# Copiamos el código fuente
COPY . .

# Puerto del backend
EXPOSE 4000

# Ejecutamos TypeScript directamente con ts-node-dev
# --respawn → reinicia si hay cambios (hot reload)
# --transpile-only → más rápido, sin verificación de tipos
CMD ["npx", "ts-node-dev", "--respawn", "--transpile-only", "src/index.ts"]
