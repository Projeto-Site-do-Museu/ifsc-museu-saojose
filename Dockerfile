FROM scratch AS modelos
ADD https://raw.githubusercontent.com/Projeto-Site-do-Museu/museu-3D/bfe457e09abd6db7f43be4210d5399a4f59ddae2/sprint6/machado/machadoV1_LoRes.glb /machado.glb
ADD https://raw.githubusercontent.com/Projeto-Site-do-Museu/museu-3D/bfe457e09abd6db7f43be4210d5399a4f59ddae2/sprint6/zoolito/zoolitoV2_LowPoly.glb /zoolito.glb

FROM node:20-alpine AS builder
WORKDIR /app

RUN apk add --no-cache libc6-compat

COPY package.json package-lock.json ./
RUN npm ci --include=dev

COPY prisma ./prisma/
RUN npx prisma generate

COPY . .
RUN npm run build && npm prune --omit=dev --ignore-scripts && rm -rf .next/cache

ENV NODE_ENV=production

FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN apk add --no-cache libc6-compat
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=modelos --chown=nextjs:nodejs / /app/public/modelos-3d/
RUN node -e "for (const nome of ['machado','zoolito']) { const b = require('fs').readFileSync('public/modelos-3d/'+nome+'.glb'); if (b.toString('ascii',0,4) !== 'glTF' || b.readUInt32LE(8) !== b.length) throw Error('Modelo invalido: '+nome); }"
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder /app/next.config.mjs ./next.config.mjs
COPY --from=builder /app/src/lib ./src/lib
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/scripts ./scripts
COPY --from=builder --chown=nextjs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nextjs:nodejs /app/node_modules ./node_modules

RUN mkdir -p /app/uploads && chown -R nextjs:nodejs /app/uploads

USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0"]
