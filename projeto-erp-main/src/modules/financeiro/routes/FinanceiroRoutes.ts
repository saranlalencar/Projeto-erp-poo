import { Router } from 'express';
import { requireAuth, requireRole } from '../../auth/AuthMiddleware';
import { FinanceiroController } from '../controllers/FinanceiroController';

const router = Router();
router.use(requireAuth);

router.get('/',           FinanceiroController.listar);
router.get('/:id',        FinanceiroController.buscarPorId);
router.post('/',          FinanceiroController.criar);
router.put('/:id',        FinanceiroController.atualizar);
router.delete('/:id',     requireRole('admin'), FinanceiroController.excluir);
router.patch('/:id/pago', FinanceiroController.marcarPago);

export default router;
