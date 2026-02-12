import crypto from 'crypto';
import { env } from '../config/env.js';

function unauthorized(res, message = 'Unauthorized') {
  return res.status(401).json({ error: message });
}

export function requireBotToken(req, res, next) {
  const auth = req.headers.authorization || '';
  if (auth !== `Bearer ${env.botToBackendToken}`) {
    return unauthorized(res, 'Invalid bot token');
  }
  return next();
}

/**
 * Plugin usa assinatura HMAC SHA-256 em cada request:
 * X-Timestamp: epoch seconds
 * X-Signature: hex(hmac(secret, `${timestamp}.${rawBodyOrEmpty}`))
 */
export function requirePluginHmac(req, res, next) {
  const timestamp = req.headers['x-timestamp'];
  const signature = req.headers['x-signature'];

  if (!timestamp || !signature) {
    return unauthorized(res, 'Missing plugin signature headers');
  }

  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - Number(timestamp)) > 300) {
    return unauthorized(res, 'Expired timestamp');
  }

  const rawBody = req.rawBody || '';
  const payload = `${timestamp}.${rawBody}`;
  const expected = crypto
    .createHmac('sha256', env.pluginSharedSecret)
    .update(payload)
    .digest('hex');

  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature)))) {
    return unauthorized(res, 'Invalid plugin signature');
  }

  return next();
}

export function validateInfinitePayWebhook(req, res, next) {
  const signature = req.headers['x-infinitepay-signature'];
  if (!signature) {
    return unauthorized(res, 'Missing webhook signature');
  }

  const expected = crypto
    .createHmac('sha256', env.webhookSecret)
    .update(req.rawBody || '')
    .digest('hex');

  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature)))) {
    return unauthorized(res, 'Invalid webhook signature');
  }

  return next();
}
