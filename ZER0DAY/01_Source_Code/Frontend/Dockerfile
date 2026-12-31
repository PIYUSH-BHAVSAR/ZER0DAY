FROM node:24-slim
WORKDIR /srv/frontend
COPY package*.json ./
RUN npm ci
COPY src src
COPY public public
COPY index.html vite.config.ts tsconfig.json ./
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
