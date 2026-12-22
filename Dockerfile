# The whole product in one container: the site and its API on one origin.
# Built once on the native machine: the output is plain files, the same for every platform.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build:app

FROM --platform=$BUILDPLATFORM node:24-alpine AS modules
WORKDIR /app
COPY package.json package-lock.json ./
# The server needs three small packages; the site is already plain files.
RUN node -e "const p=require('./package.json');const keep=['hono','@hono/node-server','zod'];const l=require('./package-lock.json').packages;require('fs').writeFileSync('/tmp/list',keep.map(k=>k+'@'+l['node_modules/'+k].version).join(' '))" \
 && mkdir /deps && cd /deps && npm init -y >/dev/null && npm install --omit=dev --ignore-scripts --no-audit --no-fund $(cat /tmp/list)

FROM node:24-alpine
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8787 DATA_DIR=/data
WORKDIR /app
COPY --from=modules /deps/node_modules ./node_modules
COPY package.json ./
COPY server ./server
COPY src/lib ./src/lib
COPY src/data ./src/data
COPY --from=build /app/out ./out
RUN rm -rf server/test && mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8787/api/health || exit 1
CMD ["node", "server/index.ts"]
