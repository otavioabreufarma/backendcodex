import axios from 'axios';
import { env } from '../config/env.js';

export async function notifyBot(payload) {
  if (!process.env.BOT_WEBHOOK_URL) return;

  await axios.post(process.env.BOT_WEBHOOK_URL, payload, {
    headers: {
      Authorization: `Bearer ${env.backendToBotToken}`
    }
  });
}
