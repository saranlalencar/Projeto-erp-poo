import prisma from '../../../config/database';
import { supabaseAdmin } from '../../../config/supabase';
import { ValidationError } from '../../../core/BaseModel';
import {
  BaseUser,
  UserConstructorData,
  UserCreateData,
  UserRole,
  IMatrizPermissoes,
  PERMISSOES_ADMIN,
} from './BaseUser';

// ── AdminUser ─────────────────────────────────────────────────
//
// Obrigatoriedades: name, email, password (via Supabase Auth)
// Restrições:
//   - Acesso total à matriz de permissões
//   - Não pode bloquear a si mesmo
//   - Criação de outros usuários delegada ao UserFactory

export class AdminUser extends BaseUser {
  constructor(data: UserConstructorData) {
    super({ ...data, role: 'admin' });
  }

  getPermissoes(): IMatrizPermissoes {
    return PERMISSOES_ADMIN;
  }

  getDescricaoPerfil(): string {
    return 'Administrador — acesso total ao sistema';
  }

  async bloquearUsuario(userId: string): Promise<void> {
    if (userId === this.id) {
      throw new ValidationError(['Administrador não pode bloquear a si mesmo']);
    }
    await prisma.user.update({ where: { id: userId }, data: { status: 'bloqueado' } });
  }

  async desbloquearUsuario(userId: string): Promise<void> {
    await prisma.user.update({ where: { id: userId }, data: { status: 'ativo' } });
  }

  async atualizarPerfil(data: { name?: string; telefone?: string; avatar?: string }): Promise<void> {
    if (data.name     !== undefined) this.name     = data.name;
    if (data.telefone !== undefined) this.telefone = data.telefone ?? null;
    if (data.avatar   !== undefined) this.avatar   = data.avatar   ?? null;

    this.assertValid();

    await prisma.user.update({
      where: { id: this.id },
      data:  { name: this.name, telefone: this.telefone, avatar: this.avatar },
    });
  }

  static async create(data: UserCreateData): Promise<AdminUser> {
    const temp = new AdminUser({
      id: '', name: data.name, email: data.email,
      role: 'admin', status: 'ativo',
      avatar: data.avatar, telefone: data.telefone,
      createdAt: new Date(), updatedAt: new Date(),
    });
    temp.assertValid();

    const { data: auth, error } = await supabaseAdmin.auth.admin.createUser({
      email:         data.email,
      password:      data.password,
      user_metadata: { name: data.name, role: 'admin' as UserRole },
      email_confirm: true,
    });
    if (error || !auth.user) throw new Error(error?.message ?? 'Falha ao criar usuário no Supabase');

    const record = await prisma.user.create({
      data: {
        id:            auth.user.id,
        name:          data.name,
        email:         data.email,
        password:      'supabase_managed',
        role:          'admin',
        status:        'ativo',
        avatar:        data.avatar   ?? null,
        telefone:      data.telefone ?? null,
        emailVerified: true,
      },
    });

    return new AdminUser(record as UserConstructorData);
  }
}
