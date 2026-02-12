/**
 * Store em memória para bootstrap rápido.
 * Em produção, substitua por Prisma/TypeORM em PostgreSQL usando o schema em docs/database.sql.
 */
export const store = {
  users: new Map(), // key: discordId -> { discordId, steamId, createdAt }
  orders: new Map(), // key: orderNsu -> { ... }
  subscriptions: new Map(), // key: steamId:serverId -> { ... }
  serverPlans: {
    alpha: {
      VIP: { priceCents: 2990, days: 30 },
      'VIP+': { priceCents: 4990, days: 30 }
    },
    bravo: {
      VIP: { priceCents: 3490, days: 30 },
      'VIP+': { priceCents: 5490, days: 30 }
    }
  }
};

export function getSubKey(steamId, serverId) {
  return `${steamId}:${serverId}`;
}
