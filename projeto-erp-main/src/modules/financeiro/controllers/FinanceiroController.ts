import { Response } from 'express';
import { AuthRequest } from '../../auth/AuthMiddleware';
import { ContaFinanceiraModel, TipoConta } from '../entities/ContaFinanceiraModel';
import { ValidationError } from '../../../core/BaseModel';

export class FinanceiroController {
  static async listar(req: AuthRequest, res: Response): Promise<void> {
    const { tipo } = req.query as { tipo?: string };
    const contas = await ContaFinanceiraModel.findAll(tipo as TipoConta | undefined);
    res.json(contas.map((c) => c.toJSON()));
  }

  static async buscarPorId(req: AuthRequest, res: Response): Promise<void> {
    const id = Number(req.params['id']);
    const conta = await ContaFinanceiraModel.findById(id);
    if (!conta) { res.status(404).json({ error: 'conta_nao_encontrada' }); return; }
    res.json(conta.toJSON());
  }

  static async criar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { tipo, descricao, valor, pago = false, vencimento } = req.body;
      const conta = await ContaFinanceiraModel.create({
        tipo, descricao, valor: Number(valor), pago: Boolean(pago), vencimento,
      });
      res.status(201).json({ success: true, conta: conta.toJSON() });
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(422).json({ error: 'dados_invalidos', detalhes: err.errors }); return;
      }
      res.status(500).json({ error: 'erro_interno' });
    }
  }

  static async atualizar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id = Number(req.params['id']);
      const conta = await ContaFinanceiraModel.findById(id);
      if (!conta) { res.status(404).json({ error: 'conta_nao_encontrada' }); return; }

      const { tipo, descricao, valor, pago, vencimento } = req.body;
      await conta.update({
        tipo,
        descricao,
        valor:      valor !== undefined ? Number(valor) : undefined,
        pago:       pago  !== undefined ? Boolean(pago) : undefined,
        vencimento,
      });
      res.json({ success: true, conta: conta.toJSON() });
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(422).json({ error: 'dados_invalidos', detalhes: err.errors }); return;
      }
      res.status(500).json({ error: 'erro_interno' });
    }
  }

  static async excluir(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id = Number(req.params['id']);
      const conta = await ContaFinanceiraModel.findById(id);
      if (!conta) { res.status(404).json({ error: 'conta_nao_encontrada' }); return; }

      await conta.excluir();
      res.json({ success: true });
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(422).json({ error: 'exclusao_bloqueada', detalhes: err.errors }); return;
      }
      res.status(500).json({ error: 'erro_interno' });
    }
  }

  static async marcarPago(req: AuthRequest, res: Response): Promise<void> {
    const id = Number(req.params['id']);
    const { pago } = req.body;
    if (pago === undefined) { res.status(400).json({ error: 'campo_pago_obrigatorio' }); return; }

    const conta = await ContaFinanceiraModel.findById(id);
    if (!conta) { res.status(404).json({ error: 'conta_nao_encontrada' }); return; }

    await conta.marcarPago(Boolean(pago));
    res.json({ success: true, conta: conta.toJSON() });
  }
}
