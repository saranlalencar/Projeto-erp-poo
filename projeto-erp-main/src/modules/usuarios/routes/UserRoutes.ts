import { Router } from 'express';
import { requireAuth, requireRole } from '../../auth/AuthMiddleware';
import { UserController } from '../controllers/UserController';

const router = Router();
router.use(requireAuth);

router.get('/',                    requireRole('admin'), UserController.listar);
router.get('/pendentes',           requireRole('admin'), UserController.listarPendentes);  // ← add
router.post('/',                   requireRole('admin'), UserController.criar);
router.delete('/:id',              requireRole('admin'), UserController.excluir);
router.patch('/:id/status',        requireRole('admin'), UserController.atualizarStatus);
router.patch('/:id/aprovar',       requireRole('admin'), UserController.aprovar);          // ← add
router.patch('/:id/rejeitar',      requireRole('admin'), UserController.rejeitar);         // ← add

export default router;