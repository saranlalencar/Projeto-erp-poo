import prisma from '../../../config/database';
import { supabaseAdmin } from '../../../config/supabase';
import {
  BaseUser,
  UserConstructorData,
  UserCreateData,
  UserRole,
  IMatrizPermissoes,
  PERMISSOES_VENDEDOR,
} from './BaseUser';

// ── VendedorUser ──────────────────────────────────────────────
//
// Obrigatoriedades: name, email, password (via Supabase Auth)
// Restrições:
//   - Sem acesso ao módulo de usuários
//   - Sem permissão de exclusão em nenhum módulo
//   - Estoque e Financeiro: somente leitura

export class VendedorUser extends BaseUser {
  constructor(data: UserConstructorData) {
    super({ ...data, role: 'vendedor' });
  }

  getPermissoes(): IMatrizPermissoes {
    return PERMISSOES_VENDEDOR;
  }

  getDescricaoPerfil(): string {
    return 'Vendedor — cria e acompanha vendas; visualiza estoque e financeiro';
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

  static async create(data: UserCreateData): Promise<VendedorUser> {
    const temp = new VendedorUser({
      id: '', name: data.name, email: data.email,
      role: 'vendedor', status: 'ativo',
      avatar: data.avatar, telefone: data.telefone,
      createdAt: new Date(), updatedAt: new Date(),
    });
    temp.assertValid();

    const { data: auth, error } = await supabaseAdmin.auth.admin.createUser({
      email:         data.email,
      password:      data.password,
      user_metadata: { name: data.name, role: 'vendedor' as UserRole },
      email_confirm: true,
    });
    if (error || !auth.user) throw new Error(error?.message ?? 'Falha ao criar usuário no Supabase');

    const record = await prisma.user.create({
      data: {
        id:            auth.user.id,
        name:          data.name,
        email:         data.email,
        password:      'supabase_managed',
        role:          'vendedor',
        status:        'ativo',
        avatar:        data.avatar   ?? null,
        telefone:      data.telefone ?? null,
        emailVerified: true,
      },
    });

    return new VendedorUser(record as UserConstructorData);
  }
}
