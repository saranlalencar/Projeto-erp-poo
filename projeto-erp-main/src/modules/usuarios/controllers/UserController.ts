import { Response } from 'express';
import { AuthRequest } from '../../auth/AuthMiddleware';
import { UserFactory } from '../factories/UserFactory';
import { AdminUser } from '../entities/AdminUser';
import { UserRole } from '../entities/BaseUser';
import { ValidationError } from '../../../core/BaseModel';
import { gerarSenhaTemporaria } from '../../../shared/utils/password';
import { supabaseAdmin } from '../../../config/supabase';
import prisma from '../../../config/database';

export class UserController {
  static async listar(_req: AuthRequest, res: Response): Promise<void> {
  const users = await UserFactory.findAll();
  // Filtra pendentes — eles ficam só na seção de solicitações
  res.json(users.map((u) => u.toJSON()).filter((u: Record<string, unknown>) => u.status !== 'pendente'));
}

  static async listarPendentes(_req: AuthRequest, res: Response): Promise<void> {
    try {
      const pendentes = await prisma.user.findMany({
        where: { status: 'pendente' },
        select: { id: true, name: true, email: true, role: true },
        orderBy: { createdAt: 'asc' },
      });
      res.json(pendentes);
    } catch (err) {
      console.error('[UserController.listarPendentes]', err);
      res.status(500).json({ error: 'erro_interno' });
    }
  }

  static async aprovar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id = String(req.params['id']);

      const user = await prisma.user.findUnique({ where: { id } });
      if (!user) { res.status(404).json({ error: 'usuario_nao_encontrado' }); return; }
      if (user.status !== 'pendente') { res.status(400).json({ error: 'usuario_nao_pendente' }); return; }

      await prisma.user.update({ where: { id }, data: { status: 'ativo' } });

      // Desbloqueia também no Supabase Auth (caso esteja banido/inativo)
      await supabaseAdmin.auth.admin.updateUserById(id, { ban_duration: 'none' });

      res.json({ success: true });
    } catch (err) {
      console.error('[UserController.aprovar]', err);
      res.status(500).json({ error: 'erro_interno' });
    }
  }

  static async rejeitar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id = String(req.params['id']);

      const user = await prisma.user.findUnique({ where: { id } });
      if (!user) { res.status(404).json({ error: 'usuario_nao_encontrado' }); return; }
      if (user.status !== 'pendente') { res.status(400).json({ error: 'usuario_nao_pendente' }); return; }

      // Remove do Supabase Auth e do banco
      await supabaseAdmin.auth.admin.deleteUser(id);
      await prisma.user.delete({ where: { id } });

      res.json({ success: true });
    } catch (err) {
      console.error('[UserController.rejeitar]', err);
      res.status(500).json({ error: 'erro_interno' });
    }
  }

  static async criar(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { name, email, role = 'vendedor' } = req.body as {
        name: string; email: string; role?: UserRole;
      };
      const senhaTemporaria = gerarSenhaTemporaria();
      const novoUsuario = await UserFactory.criar({ name, email, password: senhaTemporaria, role });

      res.status(201).json({ success: true, user: novoUsuario.toJSON(), senhaTemporaria });
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(422).json({ error: 'dados_invalidos', detalhes: err.errors }); return;
      }
      const msg = String(err).toLowerCase();
      if (msg.includes('already') || msg.includes('registered') || msg.includes('email')) {
        res.status(409).json({ error: 'email_em_uso' }); return;
      }
      console.error('[UserController.criar]', err);
      res.status(500).json({ error: 'erro_interno', detail: String(err) });
    }
  }

  static async excluir(req: AuthRequest, res: Response): Promise<void> {
    const id = String(req.params['id']);
    if (id === req.user?.id) {
      res.status(400).json({ error: 'auto_delecao_proibida' }); return;
    }
    const user = await UserFactory.findById(id);
    if (!user) { res.status(404).json({ error: 'usuario_nao_encontrado' }); return; }

    await supabaseAdmin.auth.admin.deleteUser(id);
    await prisma.user.delete({ where: { id } });
    res.json({ success: true });
  }

  static async atualizarStatus(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id     = String(req.params['id']);
      const { status } = req.body as { status: string };

      const adminUser = await UserFactory.findById(req.user!.id) as AdminUser;
      const alvo = await UserFactory.findById(id);
      if (!alvo) { res.status(404).json({ error: 'usuario_nao_encontrado' }); return; }

      if (status === 'bloqueado')  await adminUser.bloquearUsuario(id);
      else if (status === 'ativo') await adminUser.desbloquearUsuario(id);
      else { res.status(400).json({ error: 'status_invalido' }); return; }

      const atualizado = await UserFactory.findById(id);
      res.json({ success: true, user: atualizado?.toJSON() });
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(422).json({ error: 'operacao_invalida', detalhes: err.errors }); return;
      }
      res.status(500).json({ error: 'erro_interno' });
    }
  }
}