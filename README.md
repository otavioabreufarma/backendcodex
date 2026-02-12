# Sistema Integrado de VIP (Rust + Discord + Backend)

Projeto base completo para venda de VIP/VIP+ em dois servidores Rust com integração entre:
- **Backend** Node.js + Express
- **Bot** Discord.js v14
- **Plugin** Rust (uMod/Oxide C#)

## 1) Arquitetura geral

```mermaid
flowchart LR
  U[Usuário no Discord] --> B[Bot Discord]
  B -->|REST + Bearer| API[Backend Express]
  API -->|Checkout Link| P[InfinitePay]
  P -->|Webhook assinado| API
  API -->|Notificação HTTP + Bearer| B
  R[Rust Server + Plugin] -->|REST + HMAC| API
```

### Fluxo principal de compra
1. Jogador clica **Vincular Contas** no bot.
2. Bot chama `POST /api/auth/steam/start` e envia link OpenID por DM.
3. Usuário autentica Steam e backend grava vínculo `discordId ↔ steamId`.
4. Usuário escolhe servidor/plano no bot.
5. Bot chama `POST /api/orders` e recebe `paymentUrl`.
6. Usuário paga no InfinitePay.
7. InfinitePay envia webhook assinado para backend.
8. Backend ativa assinatura VIP e notifica bot.
9. Plugin Rust consulta backend para aplicar/remover permissão in-game.

## 2) Estrutura de pastas

```txt
.
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   └── .env.example
├── bot/
│   ├── src/
│   │   ├── config/
│   │   └── services/
│   └── .env.example
├── plugin/
│   └── VipBridge.cs
└── docs/
    └── database.sql
```

## 3) Modelos de dados

### Users
- `discord_id` (unique)
- `steam_id` (unique)
- `created_at`

### Orders
- `order_nsu` (unique)
- `status` (`pending`, `paid`, `failed`, `refunded`)
- `amount_cents`, `plan`, `server_id`
- `provider_reference`, `payment_url`

### VIP Subscriptions
- `steam_id`
- `server_id`
- `started_at`, `expires_at`
- `status` (`active`, `expired`)
- `source_order_nsu`

## 4) Endpoints REST e integração

### 4.1 Auth / vínculo Steam

#### `POST /api/auth/steam/start`
**Uso:** bot inicia vínculo.

Request:
```json
{
  "discordId": "123456789012345678"
}
```
Response:
```json
{
  "openIdUrl": "https://steamcommunity.com/openid/login?...",
  "state": "eyJkaXNjb3JkSWQiOiIx..."
}
```

#### `GET /api/auth/steam/callback`
**Uso:** callback OpenID da Steam (browser).

---

### 4.2 Pedidos / pagamentos

#### `POST /api/orders`
**Auth:** `Authorization: Bearer BOT_TO_BACKEND_TOKEN`

Request:
```json
{
  "discordId": "123456789012345678",
  "serverId": "alpha",
  "plan": "VIP+"
}
```
Response:
```json
{
  "orderNsu": "ORD-1730000000000",
  "status": "pending",
  "paymentUrl": "https://pay.infinitepay.io/..."
}
```

#### `POST /api/orders/webhooks/infinitepay`
**Auth:** `X-InfinitePay-Signature` (HMAC SHA-256)

Exemplo payload:
```json
{
  "external_reference": "ORD-1730000000000",
  "status": "paid"
}
```

---

### 4.3 VIP / plugin

#### `GET /api/vip/status/:steamId?serverId=alpha`
**Auth plugin:**
- `X-Timestamp`
- `X-Signature: hex(hmac_sha256(secret, "{timestamp}.{rawBody}"))`

Response ativo:
```json
{
  "hasVip": true,
  "plan": "VIP",
  "startedAt": "2026-01-01T00:00:00.000Z",
  "expiresAt": "2026-01-31T00:00:00.000Z"
}
```

Response sem VIP:
```json
{
  "hasVip": false
}
```

#### `POST /api/vip/expire`
**Auth:** Bearer BOT_TO_BACKEND_TOKEN (rota administrativa)

---

### 4.4 Notificações backend -> bot

#### `POST http://bot/internal/backend-events`
**Auth:** `Authorization: Bearer BACKEND_TO_BOT_TOKEN`

Payload ativação:
```json
{
  "discordId": "123456789012345678",
  "event": "vip_activated",
  "steamId": "7656119...",
  "serverId": "alpha",
  "expiresAt": "2026-01-31T00:00:00.000Z"
}
```

Payload expiração:
```json
{
  "discordId": "123456789012345678",
  "event": "vip_expired",
  "steamId": "7656119...",
  "serverId": "alpha"
}
```

## 5) Segurança

- **Bot -> Backend:** Bearer token (`BOT_TO_BACKEND_TOKEN`).
- **Backend -> Bot:** Bearer token separado (`BACKEND_TO_BOT_TOKEN`).
- **Plugin -> Backend:** HMAC SHA-256 + timestamp (anti-replay de 5 min).
- **Webhook InfinitePay:** HMAC SHA-256 validado com `INFINITEPAY_WEBHOOK_SECRET`.
- **Rotas privadas:** protegidas por middleware de autenticação.

## 6) Como rodar (produção/base)

### Backend
```bash
cd backend
cp .env.example .env
npm install
npm start
```

### Bot
```bash
cd bot
cp .env.example .env
npm install
npm start
```

### Plugin
1. Copiar `plugin/VipBridge.cs` para `oxide/plugins` do servidor Rust.
2. Editar config gerada para apontar `Backend Base URL`, `Server ID` e `Plugin Shared Secret`.
3. Recarregar plugin (`oxide.reload VipBridge`).

## 7) Expiração automática (recomendado)

Criar job no backend (cron/queue) para:
1. Buscar `vip_subscriptions` com `expires_at <= NOW()` e `status=active`.
2. Marcar como `expired`.
3. Notificar bot (`vip_expired`).
4. Plugin removerá permissões na próxima consulta.
