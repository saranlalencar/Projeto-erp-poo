import { Router } from 'express';
import { requireAuth } from '../../auth/AuthMiddleware';
import { NotificacaoController } from '../controllers/NotificacaoController';

const router = Router();
router.use(requireAuth);

router.get('/', NotificacaoController.listar);

export default router;
