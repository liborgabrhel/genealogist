FROM node:26-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY tsconfig.json remix.json server.ts ./
COPY app ./app
COPY db/migrations ./db/migrations
COPY public ./public

# The database outlives the container: mount a volume here.
ENV DATABASE_PATH=/data/genealogist.sqlite
RUN mkdir /data && chown node:node /data
VOLUME /data

USER node
EXPOSE 3000
CMD ["node", "--import", "remix/node-tsx", "server.ts"]
