
FROM node:22

WORKDIR /app

# Installa pnpm
RUN npm install -g pnpm@10.33.0

# Copia i file delle dipendenze
COPY package.json pnpm-lock.yaml ./

# Installa le dipendenze
RUN pnpm install --frozen-lockfile

# Copia il progetto React
COPY . .

EXPOSE 5173

# Avvia Vite, accessibile dall'esterno del container
CMD ["pnpm", "dev", "--host", "0.0.0.0"]
