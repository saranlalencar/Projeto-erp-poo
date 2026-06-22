import express from 'express';
import cors from 'cors';

import authRoutes         from './modules/auth/AuthRoutes';
import userRoutes         from './modules/usuarios/routes/UserRoutes';
import clienteRoutes      from './modules/clientes/routes/ClienteRoutes';
import estoqueRoutes      from './modules/estoque/routes/EstoqueRoutes';
import vendaRoutes        from './modules/vendas/routes/VendaRoutes';
import financeiroRoutes   from './modules/financeiro/routes/FinanceiroRoutes';
import notificacaoRoutes  from './modules/notificacoes/routes/NotificacaoRoutes';

const app = express();

const ALLOWED_ORIGINS = [
  process.env.FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
].filter(Boolean) as string[];

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) { cb(null, true); return; }
    const ok = ALLOWED_ORIGINS.includes(origin)
      || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      || /^https:\/\/[a-z0-9-]+(\.vercel\.app)$/.test(origin);
    cb(null, ok ? origin : false);
  },
  credentials: true,
}));
app.use(express.json());

app.get('/', (_req, res) => res.json({ mensagem: 'Servidor funcionando!' }));

app.use('/auth',              authRoutes);
app.use('/api/users',         userRoutes);
app.use('/api/clientes',      clienteRoutes);
app.use('/api/estoque',       estoqueRoutes);
app.use('/api/vendas',        vendaRoutes);
app.use('/api/financeiro',    financeiroRoutes);
app.use('/api/notificacoes',  notificacaoRoutes);

export default app;
