import axios from 'axios';
import { env } from '../config/env.js';

const api = axios.create({
  baseURL: env.backendBaseUrl,
  headers: {
    Authorization: `Bearer ${env.botToBackendToken}`
  }
});

export async function requestSteamLink(discordId) {
  const { data } = await api.post('/api/auth/steam/start', { discordId });
  return data;
}

export async function createVipOrder(discordId, serverId, plan) {
  const { data } = await api.post('/api/orders', { discordId, serverId, plan });
  return data;
}
