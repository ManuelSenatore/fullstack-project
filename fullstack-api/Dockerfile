
FROM node:22

WORKDIR /app

# Installa una versione specifica di pnpm
RUN npm install -g pnpm@10.33.0

# Copia i file delle dipendenze
COPY package.json pnpm-lock.yaml ./

# Installa rispettando il lockfile
RUN pnpm install --frozen-lockfile

# Copia il codice dell'applicazione
COPY . .

EXPOSE 3000

CMD ["pnpm", "dev"]
