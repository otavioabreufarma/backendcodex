import { z } from 'zod';

export const linkStartSchema = z.object({
  discordId: z.string().min(17).max(20)
});

export const createOrderSchema = z.object({
  discordId: z.string().min(17).max(20),
  serverId: z.enum(['alpha', 'bravo']),
  plan: z.enum(['VIP', 'VIP+'])
});

export const botNotificationSchema = z.object({
  discordId: z.string().min(17).max(20),
  event: z.enum(['vip_activated', 'vip_expired']),
  steamId: z.string(),
  serverId: z.string(),
  expiresAt: z.string().datetime().optional()
});
