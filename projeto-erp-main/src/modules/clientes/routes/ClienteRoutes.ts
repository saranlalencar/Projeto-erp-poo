import { Router } from 'express';
import { requireAuth, requireRole } from '../../auth/AuthMiddleware';
import { ClienteController } from '../controllers/ClienteController';

const router = Router();
router.use(requireAuth);

router.get('/',      ClienteController.listar);
router.get('/:id',   ClienteController.buscarPorId);
router.post('/',     ClienteController.criar);
router.put('/:id',   ClienteController.atualizar);
router.delete('/:id', requireRole('admin'), ClienteController.excluir);

export default router;
