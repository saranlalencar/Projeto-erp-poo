import { Response } from 'express';
import prisma from '../../../config/database';
import { AuthRequest } from '../../auth/AuthMiddleware';
import { VendaModel } from '../entities/VendaModel';

export class VendaController {
  static async listar(_req: AuthRequest, res: Response): Promise<void> {
    const vendas = await prisma.venda.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        cliente:     true,
        funcionario: true,
        user:  { select: { id: true, name: true, email: true, role: true } },
        itens: { include: { produto: true } },
      },
    });
    res.json(vendas);
  }

  static async buscarPorId(req: AuthRequest, res: Response): Promise<void> {
    const id = Number(req.params['id']);
    const venda = await prisma.venda.findUnique({
      where: { id },
      include: {
        cliente: true, funcionario: true,
        user:  { select: { id: true, name: true, email: true, role: true } },
        itens: { include: { produto: true } },
      },
    });
    if (!venda) { res.status(404).json({ error: 'venda_nao_encontrada' }); return; }
    res.json(venda);
  }

  static async criar(req: AuthRequest, res: Response): Promise<void> {
    const { clienteId, funcionarioId, itens } = req.body as {
      clienteId: number; funcionarioId?: number;
      itens: Array<{ produtoId: number; quantidade: number }>;
    };

    if (!clienteId || !itens || itens.length === 0) {
      res.status(400).json({ error: 'campos_obrigatorios' }); return;
    }

    try {
      let funcId = funcionarioId;
      if (!funcId && req.user?.email) {
        const func = await prisma.funcionario.findUnique({ where: { email: req.user.email } });
        if (func) funcId = func.id;
      }

      const modelo = await VendaModel.create({
        clienteId,
        funcionarioId: funcId,
        userId:        req.user?.id ?? null,
        itens,
      });

      const venda = await prisma.venda.findUnique({
        where: { id: modelo.id },
        include: {
          cliente: true, funcionario: true,
          user:  { select: { id: true, name: true, email: true, role: true } },
          itens: { include: { produto: true } },
        },
      });
      res.status(201).json({ success: true, venda });
    } catch (err: unknown) {
      const e = err as { message?: string; produto?: string; disponivel?: number; produtoId?: number };
      if (e.message === 'estoque_insuficiente') {
        res.status(422).json({ error: 'estoque_insuficiente', produto: e.produto, disponivel: e.disponivel });
      } else if (e.message === 'produto_nao_encontrado') {
        res.status(404).json({ error: 'produto_nao_encontrado', produtoId: e.produtoId });
      } else {
        res.status(500).json({ error: 'erro_interno' });
      }
    }
  }

  static async atualizarStatus(req: AuthRequest, res: Response): Promise<void> {
    const id = Number(req.params['id']);
    const { status } = req.body as { status: string };
    const registro = await prisma.venda.findUnique({ where: { id } });
    if (!registro) { res.status(404).json({ error: 'venda_nao_encontrada' }); return; }

    try {
      const venda = new VendaModel(registro);
      await venda.updateStatus(status);
      const atualizada = await prisma.venda.findUnique({
        where: { id },
        include: {
          cliente: true, funcionario: true,
          user:  { select: { id: true, name: true, email: true, role: true } },
          itens: { include: { produto: true } },
        },
      });
      res.json({ success: true, venda: atualizada });
    } catch (err: unknown) {
      const e = err as { message?: string };
      if (e.message === 'status_invalido') res.status(400).json({ error: 'status_invalido' });
      else res.status(500).json({ error: 'erro_interno' });
    }
  }
}
