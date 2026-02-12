import { Router } from 'express';
import { env } from '../config/env.js';
import { store } from '../services/store.js';
import { linkStartSchema } from '../utils/schemas.js';

const router = Router();

router.post('/steam/start', (req, res) => {
  const parsed = linkStartSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const { discordId } = parsed.data;
  const state = Buffer.from(JSON.stringify({ discordId, nonce: Date.now() })).toString('base64url');

  const openIdUrl = new URL('https://steamcommunity.com/openid/login');
  openIdUrl.searchParams.set('openid.ns', 'http://specs.openid.net/auth/2.0');
  openIdUrl.searchParams.set('openid.mode', 'checkid_setup');
  openIdUrl.searchParams.set('openid.return_to', `${env.steamReturnUrl}?state=${state}`);
  openIdUrl.searchParams.set('openid.realm', env.steamRealm);
  openIdUrl.searchParams.set('openid.identity', 'http://specs.openid.net/auth/2.0/identifier_select');
  openIdUrl.searchParams.set('openid.claimed_id', 'http://specs.openid.net/auth/2.0/identifier_select');

  return res.json({ openIdUrl: openIdUrl.toString(), state });
});

router.get('/steam/callback', (req, res) => {
  const { state, 'openid.claimed_id': claimedId } = req.query;
  if (!state || !claimedId) {
    return res.status(400).send('Missing state or claimed_id');
  }

  const decoded = JSON.parse(Buffer.from(String(state), 'base64url').toString());
  const discordId = decoded.discordId;
  const steamId = String(claimedId).split('/').pop();

  store.users.set(discordId, {
    discordId,
    steamId,
    createdAt: new Date().toISOString()
  });

  return res.send('Conta Steam vinculada com sucesso. Pode voltar ao Discord.');
});

export default router;
