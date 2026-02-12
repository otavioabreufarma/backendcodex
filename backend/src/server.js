import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import vipRoutes from './routes/vipRoutes.js';
import botRoutes from './routes/botRoutes.js';

const app = express();

app.use((req, _res, next) => {
  let data = '';
  req.setEncoding('utf8');
  req.on('data', (chunk) => {
    data += chunk;
  });
  req.on('end', () => {
    req.rawBody = data;
    next();
  });
});

app.use(express.json());
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));

app.get('/health', (_req, res) => res.json({ ok: true, env: env.nodeEnv }));

app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/vip', vipRoutes);
app.use('/api/bot', botRoutes);

app.listen(env.port, () => {
  console.log(`VIP backend listening on :${env.port}`);
});
