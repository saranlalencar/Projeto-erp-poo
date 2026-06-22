import { Response } from 'express';
import { AuthRequest } from '../../auth/AuthMiddleware';
import { ProdutoModel } from '../entities/ProdutoModel';
import { ValidationError } from '../../../core/BaseModel';

export class EstoqueController {
  static async listar(req: AuthRequest, res: Response): Promise<void> {
    const { categoria, comEstoque, busca } = req.query as {
      categoria?: string; comEstoque?: string; busca?: string;
    };
    const produtos = await ProdutoModel.findAll({
      categoria,
      comEstoque: comEstoque === 'true',
      busca,
    });
    res.json(produtos.map((p) => p.toJSON()));
  }

  static async buscarPorId(req: AuthRequest, res: Response): Promise<void> {
    const id = Number(req.params['id']);
    const produto = await ProdutoModel.findById(id);
    if (!produto) { res.status(404).json({ error: 'produto_nao_encontrado' }); return; }
    res.json(produto.toJSON());
  }

  static async criar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { nome, preco, quantidade = 0, categoria } = req.body;
      const produto = await ProdutoModel.create({
        nome, preco: Number(preco), quantidade: Number(quantidade), categoria,
      });
      res.status(201).json({ success: true, produto: produto.toJSON() });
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
      const produto = await ProdutoModel.findById(id);
      if (!produto) { res.status(404).json({ error: 'produto_nao_encontrado' }); return; }

      const { nome, preco, quantidade, categoria } = req.body;
      await produto.update({
        nome,
        preco:      preco      !== undefined ? Number(preco)      : undefined,
        quantidade: quantidade !== undefined ? Number(quantidade) : undefined,
        categoria,
      });
      res.json({ success: true, produto: produto.toJSON() });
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
      const produto = await ProdutoModel.findById(id);
      if (!produto) { res.status(404).json({ error: 'produto_nao_encontrado' }); return; }

      await produto.excluir();
      res.json({ success: true });
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(422).json({ error: 'exclusao_bloqueada', detalhes: err.errors }); return;
      }
      res.status(500).json({ error: 'erro_interno' });
    }
  }

  static async ajustarQuantidade(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id    = Number(req.params['id']);
      const delta = Number(req.body.delta);

      if (req.body.delta === undefined || isNaN(delta)) {
        res.status(400).json({ error: 'delta_invalido' }); return;
      }

      const produto = await ProdutoModel.findById(id);
      if (!produto) { res.status(404).json({ error: 'produto_nao_encontrado' }); return; }

      if (delta > 0)      await produto.adicionarEstoque(delta);
      else if (delta < 0) await produto.removerEstoque(Math.abs(delta));

      res.json({ success: true, produto: produto.toJSON() });
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(422).json({ error: 'estoque_insuficiente', detalhes: err.errors }); return;
      }
      res.status(500).json({ error: 'erro_interno' });
    }
  }
}
