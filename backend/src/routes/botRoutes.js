import { Router } from 'express';
import { botNotificationSchema } from '../utils/schemas.js';
import { env } from '../config/env.js';

const router = Router();

router.post('/notify', (req, res) => {
  const auth = req.headers.authorization || '';
  if (auth !== `Bearer ${env.backendToBotToken}`) {
    return res.status(401).json({ error: 'Invalid backend token' });
  }

  const parsed = botNotificationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  // Este endpoint representa entrega para o bot quando exposto no mesmo host.
  // Em produção, mover para serviço do bot.
  return res.json({ ok: true, received: parsed.data });
});

export default router;
