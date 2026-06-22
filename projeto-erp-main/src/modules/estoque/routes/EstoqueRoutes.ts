import { Router } from 'express';
import { requireAuth, requireRole } from '../../auth/AuthMiddleware';
import { EstoqueController } from '../controllers/EstoqueController';

const router = Router();
router.use(requireAuth);

router.get('/',                  EstoqueController.listar);
router.get('/:id',               EstoqueController.buscarPorId);
router.post('/',                 requireRole('admin'), EstoqueController.criar);
router.put('/:id',               requireRole('admin'), EstoqueController.atualizar);
router.delete('/:id',            requireRole('admin'), EstoqueController.excluir);
router.patch('/:id/quantidade',  EstoqueController.ajustarQuantidade);

export default router;
