import { Router } from 'express';
import { createOrderSchema } from '../utils/schemas.js';
import { requireBotToken, validateInfinitePayWebhook } from '../middleware/auth.js';
import { store, getSubKey } from '../services/store.js';
import { createPaymentLink } from '../services/infinitePayService.js';
import { notifyBot } from '../services/botNotifier.js';

const router = Router();

router.post('/', requireBotToken, async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const { discordId, serverId, plan } = parsed.data;
  const user = store.users.get(discordId);
  if (!user?.steamId) {
    return res.status(400).json({ error: 'Discord sem vínculo Steam' });
  }

  const planConfig = store.serverPlans[serverId][plan];
  const orderNsu = `ORD-${Date.now()}`;

  const payment = await createPaymentLink({
    orderNsu,
    amountCents: planConfig.priceCents,
    description: `${plan} ${serverId}`
  });

  const order = {
    orderNsu,
    discordId,
    steamId: user.steamId,
    serverId,
    plan,
    amountCents: planConfig.priceCents,
    status: 'pending',
    providerReference: payment.providerReference,
    paymentUrl: payment.paymentUrl,
    createdAt: new Date().toISOString()
  };

  store.orders.set(orderNsu, order);
  return res.status(201).json(order);
});

router.post('/webhooks/infinitepay', validateInfinitePayWebhook, async (req, res) => {
  const event = req.body;
  const order = store.orders.get(event.external_reference);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  if (event.status === 'paid' && order.status !== 'paid') {
    order.status = 'paid';

    const days = store.serverPlans[order.serverId][order.plan].days;
    const now = new Date();
    const end = new Date(now);
    end.setDate(now.getDate() + days);

    const sub = {
      steamId: order.steamId,
      discordId: order.discordId,
      serverId: order.serverId,
      plan: order.plan,
      startedAt: now.toISOString(),
      expiresAt: end.toISOString(),
      status: 'active',
      sourceOrderNsu: order.orderNsu
    };

    store.subscriptions.set(getSubKey(order.steamId, order.serverId), sub);

    await notifyBot({
      discordId: order.discordId,
      event: 'vip_activated',
      steamId: order.steamId,
      serverId: order.serverId,
      expiresAt: sub.expiresAt
    });
  }

  return res.json({ ok: true });
});

export default router;
