FROM node:26-alpine

ENV NODE_ENV=production
WORKDIR /app

# The version is packageManager's in package.json, so raise the two together.
RUN npm install --global pnpm@12.30.1

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile

COPY tsconfig.json remix.json server.ts ./
COPY app ./app
COPY db/migrations ./db/migrations
COPY public ./public

# The database outlives the container: mount a volume here.
ENV DATABASE_PATH=/data/genealogist.sqlite
RUN mkdir /data && chown node:node /data
VOLUME /data

# 127.0.0.1 in here is the container alone. Who reaches the port is up to `docker run -p`.
ENV HOST=0.0.0.0

USER node
EXPOSE 3000
CMD ["node", "--import", "remix/node-tsx", "server.ts"]
