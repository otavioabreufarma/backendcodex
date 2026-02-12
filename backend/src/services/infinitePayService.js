import axios from 'axios';
import { env } from '../config/env.js';

/**
 * Exemplo simplificado; adapte campos conforme contrato real da InfinitePay.
 */
export async function createPaymentLink({ orderNsu, amountCents, description }) {
  if (!env.infinitePayApiKey) {
    return {
      paymentUrl: `https://pay.sandbox.local/${orderNsu}`,
      providerReference: `sandbox-${orderNsu}`
    };
  }

  const { data } = await axios.post(
    `${env.infinitePayApiUrl}/v1/checkout-links`,
    {
      external_reference: orderNsu,
      amount_cents: amountCents,
      description
    },
    {
      headers: {
        Authorization: `Bearer ${env.infinitePayApiKey}`
      }
    }
  );

  return {
    paymentUrl: data.checkout_url,
    providerReference: data.id
  };
}
