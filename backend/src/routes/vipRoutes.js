import { Router } from 'express';
import { requirePluginHmac, requireBotToken } from '../middleware/auth.js';
import { store, getSubKey } from '../services/store.js';
import { notifyBot } from '../services/botNotifier.js';

const router = Router();

router.get('/status/:steamId', requirePluginHmac, (req, res) => {
  const { steamId } = req.params;
  const { serverId } = req.query;
  const key = getSubKey(steamId, String(serverId));
  const sub = store.subscriptions.get(key);

  if (!sub || sub.status !== 'active') {
    return res.json({ hasVip: false });
  }

  const expired = new Date(sub.expiresAt) <= new Date();
  if (expired) {
    sub.status = 'expired';
    return res.json({ hasVip: false, expired: true });
  }

  return res.json({
    hasVip: true,
    plan: sub.plan,
    startedAt: sub.startedAt,
    expiresAt: sub.expiresAt
  });
});

router.post('/expire', requireBotToken, async (req, res) => {
  const { steamId, serverId } = req.body;
  const key = getSubKey(steamId, serverId);
  const sub = store.subscriptions.get(key);
  if (!sub) return res.status(404).json({ error: 'Subscription not found' });

  sub.status = 'expired';

  if (sub.discordId) {
    await notifyBot({
      discordId: sub.discordId,
      event: 'vip_expired',
      steamId,
      serverId
    });
  }

  return res.json({ ok: true, subscription: sub });
});

router.get('/admin/subscriptions', requireBotToken, (req, res) => {
  return res.json({ data: Array.from(store.subscriptions.values()) });
});

export default router;
