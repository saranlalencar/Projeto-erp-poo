import { Response } from 'express';
import { AuthRequest } from '../../auth/AuthMiddleware';
import { NotificacaoService } from '../services/NotificacaoService';

export class NotificacaoController {
  static async listar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const notifs = await NotificacaoService.buscarPorRole(req.user!.role);
      res.json(notifs);
    } catch {
      res.status(500).json({ error: 'erro_interno' });
    }
  }
}
