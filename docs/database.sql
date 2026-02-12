-- PostgreSQL modelagem sugerida para produção

CREATE TABLE users (
  id BIGSERIAL PRIMARY KEY,
  discord_id VARCHAR(20) NOT NULL UNIQUE,
  steam_id VARCHAR(32) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE orders (
  id BIGSERIAL PRIMARY KEY,
  order_nsu VARCHAR(64) NOT NULL UNIQUE,
  discord_id VARCHAR(20) NOT NULL,
  steam_id VARCHAR(32) NOT NULL,
  server_id VARCHAR(32) NOT NULL,
  plan VARCHAR(16) NOT NULL,
  amount_cents INT NOT NULL,
  status VARCHAR(16) NOT NULL,
  provider_reference VARCHAR(64),
  payment_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);

CREATE INDEX idx_orders_discord ON orders(discord_id);
CREATE INDEX idx_orders_steam ON orders(steam_id);

CREATE TABLE vip_subscriptions (
  id BIGSERIAL PRIMARY KEY,
  steam_id VARCHAR(32) NOT NULL,
  discord_id VARCHAR(20),
  server_id VARCHAR(32) NOT NULL,
  plan VARCHAR(16) NOT NULL,
  started_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  status VARCHAR(16) NOT NULL,
  source_order_nsu VARCHAR(64) NOT NULL,
  UNIQUE(steam_id, server_id)
);

CREATE INDEX idx_vip_expires ON vip_subscriptions(expires_at, status);
