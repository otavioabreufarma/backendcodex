import express from 'express';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  Events,
  GatewayIntentBits,
  StringSelectMenuBuilder
} from 'discord.js';
import { env } from './config/env.js';
import { createVipOrder, requestSteamLink } from './services/backendApi.js';

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.DirectMessages],
  partials: ['CHANNEL']
});

function mainEmbed() {
  return new EmbedBuilder()
    .setTitle('🎟️ Painel VIP Rust')
    .setDescription('Vincule sua Steam e compre VIP/VIP+ para os servidores Alpha ou Bravo.')
    .setColor(0x2ecc71);
}

function mainComponents() {
  const linkButton = new ButtonBuilder()
    .setCustomId('link_accounts')
    .setLabel('Vincular Contas')
    .setStyle(ButtonStyle.Primary);

  const select = new StringSelectMenuBuilder()
    .setCustomId('buy_vip')
    .setPlaceholder('Escolha servidor e plano')
    .addOptions(
      { label: 'Alpha - VIP', value: 'alpha:VIP' },
      { label: 'Alpha - VIP+', value: 'alpha:VIP+' },
      { label: 'Bravo - VIP', value: 'bravo:VIP' },
      { label: 'Bravo - VIP+', value: 'bravo:VIP+' }
    );

  return [new ActionRowBuilder().addComponents(linkButton), new ActionRowBuilder().addComponents(select)];
}

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`Bot online como ${readyClient.user.tag}`);

  if (!env.panelChannelId) return;
  const channel = await readyClient.channels.fetch(env.panelChannelId);
  if (!channel || channel.type !== ChannelType.GuildText) return;

  await channel.send({
    embeds: [mainEmbed()],
    components: mainComponents()
  });
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isButton() && interaction.customId === 'link_accounts') {
      const link = await requestSteamLink(interaction.user.id);
      await interaction.reply({ content: `🔗 Vincule aqui: ${link.openIdUrl}`, ephemeral: true });
      return;
    }

    if (interaction.isStringSelectMenu() && interaction.customId === 'buy_vip') {
      const [serverId, plan] = interaction.values[0].split(':');
      const order = await createVipOrder(interaction.user.id, serverId, plan);

      const dm = await interaction.user.createDM();
      await dm.send(
        `🧾 Pedido ${order.orderNsu}\nServidor: ${serverId}\nPlano: ${plan}\nPague em: ${order.paymentUrl}`
      );

      await interaction.reply({ content: 'Te enviei o link de pagamento por DM.', ephemeral: true });
    }
  } catch (error) {
    console.error(error);
    if (interaction.isRepliable()) {
      await interaction.reply({
        content: 'Não foi possível processar sua solicitação. Verifique se a conta está vinculada.',
        ephemeral: true
      });
    }
  }
});

// Endpoint para receber notificações backend -> bot (ativação/expiração)
const app = express();
app.use(express.json());

app.post('/internal/backend-events', async (req, res) => {
  if (req.headers.authorization !== `Bearer ${env.backendToBotToken}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { discordId, event, steamId, serverId, expiresAt } = req.body;

  try {
    const user = await client.users.fetch(discordId);
    if (event === 'vip_activated') {
      await user.send(`✅ VIP ativado! Steam: ${steamId} | Servidor: ${serverId} | Expira em: ${expiresAt}`);
    }
    if (event === 'vip_expired') {
      await user.send(`⛔ Seu VIP expirou. Steam: ${steamId} | Servidor: ${serverId}`);
    }
  } catch (error) {
    console.error('Falha ao enviar DM de notificação', error);
  }

  return res.json({ ok: true });
});

app.listen(env.notifyPort, () => {
  console.log(`Notifier HTTP em :${env.notifyPort}`);
});

client.login(env.discordToken);
