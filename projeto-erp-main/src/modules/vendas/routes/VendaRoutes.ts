import { Router } from 'express';
import { requireAuth } from '../../auth/AuthMiddleware';
import { VendaController } from '../controllers/VendaController';

const router = Router();
router.use(requireAuth);

router.get('/',               VendaController.listar);
router.get('/:id',            VendaController.buscarPorId);
router.post('/',              VendaController.criar);
router.patch('/:id/status',   VendaController.atualizarStatus);

export default router;
