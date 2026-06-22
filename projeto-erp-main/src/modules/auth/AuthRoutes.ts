import { Router } from 'express';
import { requireAuth } from './AuthMiddleware';
import { AuthController } from './AuthController';

const router = Router();

// ── Rota pública ──
router.post('/register', AuthController.registrar);  // ← add

// ── Rotas protegidas ──
router.get('/me',                 requireAuth, AuthController.perfil);
router.patch('/me',               requireAuth, AuthController.atualizarPerfil);
router.post('/logout',            requireAuth, AuthController.logout);
router.post('/admin-create-user', requireAuth, AuthController.adminCriarUsuario);

export default router;