import { Response } from 'express';
import { AuthRequest } from '../../auth/AuthMiddleware';
import { ClienteModel } from '../entities/ClienteModel';
import { ValidationError } from '../../../core/BaseModel';

export class ClienteController {
  static async listar(req: AuthRequest, res: Response): Promise<void> {
    const { busca } = req.query as { busca?: string };
    const clientes = await ClienteModel.findAll(busca);
    res.json(clientes.map((c) => c.toJSON()));
  }

  static async buscarPorId(req: AuthRequest, res: Response): Promise<void> {
    const id = Number(req.params['id']);
    const cliente = await ClienteModel.findById(id);
    if (!cliente) { res.status(404).json({ error: 'cliente_nao_encontrado' }); return; }
    res.json(cliente.toJSON());
  }

  static async criar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { nome, email, telefone, cpfCnpj } = req.body;
      const cliente = await ClienteModel.create({ nome, email, telefone, cpfCnpj });
      res.status(201).json(cliente.toJSON());
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(422).json({ error: 'dados_invalidos', detalhes: err.errors }); return;
      }
      if (String(err).toLowerCase().includes('unique')) {
        res.status(409).json({ error: 'email_em_uso' }); return;
      }
      res.status(500).json({ error: 'erro_interno' });
    }
  }

  static async atualizar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id = Number(req.params['id']);
      const cliente = await ClienteModel.findById(id);
      if (!cliente) { res.status(404).json({ error: 'cliente_nao_encontrado' }); return; }

      const { nome, email, telefone, cpfCnpj } = req.body;
      await cliente.update({ nome, email, telefone, cpfCnpj });
      res.json(cliente.toJSON());
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(422).json({ error: 'dados_invalidos', detalhes: err.errors }); return;
      }
      if (String(err).toLowerCase().includes('unique')) {
        res.status(409).json({ error: 'email_em_uso' }); return;
      }
      res.status(500).json({ error: 'erro_interno' });
    }
  }

  static async excluir(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id = Number(req.params['id']);
      const cliente = await ClienteModel.findById(id);
      if (!cliente) { res.status(404).json({ error: 'cliente_nao_encontrado' }); return; }

      await cliente.excluir();
      res.json({ success: true });
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(422).json({ error: 'exclusao_bloqueada', detalhes: err.errors }); return;
      }
      res.status(500).json({ error: 'erro_interno' });
    }
  }
}
