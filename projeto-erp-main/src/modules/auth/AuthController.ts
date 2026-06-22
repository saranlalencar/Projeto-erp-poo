import { Request, Response } from 'express';
import prisma from '../../config/database';
import { supabaseAdmin } from '../../config/supabase';
import { AuthRequest } from './AuthMiddleware';
import { UserFactory } from '../usuarios/factories/UserFactory';
import { AdminUser } from '../usuarios/entities/AdminUser';
import { UserRole } from '../usuarios/entities/BaseUser';
import { ValidationError } from '../../core/BaseModel';

export class AuthController {
  // ── Cadastro público — salva como pendente aguardando aprovação ──
  static async registrar(req: Request, res: Response): Promise<void> {
    try {
      const { name, email, password, role = 'vendedor' } = req.body as {
        name: string; email: string; password: string; role?: UserRole;
      };

      if (!name?.trim() || !email?.trim() || !password) {
        res.status(400).json({ error: 'campos_obrigatorios', message: 'name, email e password são obrigatórios.' });
        return;
      }

      // 1. Cria no Supabase Auth
      const { data, error: supaError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,          // confirma direto, acesso é bloqueado pelo status pendente
        user_metadata: { name, role, self_registered: true },
      });

      if (supaError) {
        const msg = supaError.message.toLowerCase();
        if (msg.includes('already registered') || msg.includes('already been registered')) {
          res.status(409).json({ error: 'email_em_uso' }); return;
        }
        res.status(500).json({ error: 'erro_supabase', message: supaError.message }); return;
      }

      const supaId = data.user.id;

      // 2. Salva no banco com status pendente
      await prisma.user.create({
        data: {
          id:       supaId,
          name:     name.trim(),
          email:    email.trim().toLowerCase(),
          password: '',               // senha gerenciada pelo Supabase Auth
          role,
          status:   'pendente',
        },
      });

      res.status(201).json({ success: true, message: 'Solicitação enviada. Aguarde aprovação do administrador.' });
    } catch (err) {
      console.error('[AuthController.registrar]', err);
      res.status(500).json({ error: 'erro_interno', message: String(err) });
    }
  }

  static async perfil(req: AuthRequest, res: Response): Promise<void> {
    const user = await UserFactory.findById(req.user!.id);
    if (!user) { res.status(404).json({ error: 'perfil_nao_encontrado' }); return; }
    res.json(user.toJSON());
  }

  static async atualizarPerfil(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { name, telefone, role } = req.body as {
        name?: string; telefone?: string; role?: string;
      };

      const user = await UserFactory.findById(req.user!.id);
      if (!user) { res.status(404).json({ error: 'perfil_nao_encontrado' }); return; }

      if (user instanceof AdminUser) {
        await (user as AdminUser).atualizarPerfil({ name, telefone });
      } else {
        const { VendedorUser } = await import('../usuarios/entities/VendedorUser');
        await (user as InstanceType<typeof VendedorUser>).atualizarPerfil({ name, telefone });
      }

      const VALID_ROLES: UserRole[] = ['admin', 'vendedor'];
      if (role !== undefined && req.user!.role === 'admin' && VALID_ROLES.includes(role as UserRole)) {
        await prisma.user.update({ where: { id: user.id }, data: { role } });
        try {
          await supabaseAdmin.auth.admin.updateUserById(user.id, {
            user_metadata: { name: user.name, role },
          });
        } catch (supaErr) {
          console.error('[AuthController.atualizarPerfil] aviso Supabase metadata:', supaErr);
        }
      }

      const atualizado = await UserFactory.findById(req.user!.id);
      res.json(atualizado?.toJSON());
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(422).json({ error: 'dados_invalidos', detalhes: err.errors }); return;
      }
      console.error('[AuthController.atualizarPerfil]', err);
      res.status(500).json({ error: 'erro_interno' });
    }
  }

  static async logout(req: AuthRequest, res: Response): Promise<void> {
    await supabaseAdmin.auth.admin.signOut(req.headers.authorization!.slice(7));
    res.json({ success: true });
  }

  static async adminCriarUsuario(req: Request, res: Response): Promise<void> {
    try {
      const { name, email, password, role = 'vendedor' } = req.body as {
        name: string; email: string; password: string; role?: UserRole;
      };
      const novoUsuario = await UserFactory.criar({ name, email, password, role });
      const { password: _pw, ...safe } = novoUsuario.toJSON() as Record<string, unknown>;
      void _pw;
      res.status(201).json({ success: true, user: safe });
    } catch (err) {
      if (err instanceof ValidationError) {
        res.status(422).json({ error: 'dados_invalidos', detalhes: err.errors }); return;
      }
      const msg = String(err).toLowerCase();
      if (msg.includes('already registered') || msg.includes('already been registered')) {
        res.status(409).json({ error: 'email_em_uso' }); return;
      }
      res.status(500).json({ error: 'erro_supabase', message: String(err) });
    }
  }
}