import prisma from '../../../config/database';
import { BaseUser, UserRole, UserStatus, UserCreateData, UserConstructorData } from '../entities/BaseUser';
import { AdminUser } from '../entities/AdminUser';
import { VendedorUser } from '../entities/VendedorUser';

// ── UserFactory ────────────────────────────────────────────────
//
// Padrão Factory: desacopla a criação de instâncias do código
// consumidor. Basta informar o role e a factory devolve o tipo
// correto sem if/else espalhados pelo sistema.

export class UserFactory {
  static criar(data: UserCreateData & { role: UserRole }): Promise<BaseUser> {
    return data.role === 'admin'
      ? AdminUser.create(data)
      : VendedorUser.create(data);
  }

  static fromPrismaRecord(record: {
    id:        string;
    name:      string;
    email:     string;
    role:      string;
    status:    string;
    avatar:    string | null;
    telefone:  string | null;
    createdAt: Date;
    updatedAt: Date;
  }): BaseUser {
    const base: UserConstructorData = {
      ...record,
      role:   (['admin', 'vendedor'].includes(record.role) ? record.role : 'vendedor') as UserRole,
      status: (record.status === 'bloqueado' ? 'bloqueado' : 'ativo') as UserStatus,
    };
    return base.role === 'admin' ? new AdminUser(base) : new VendedorUser(base);
  }

  static async findById(id: string): Promise<BaseUser | null> {
    const record = await prisma.user.findUnique({ where: { id } });
    return record ? UserFactory.fromPrismaRecord(record) : null;
  }

  static async findAll(): Promise<BaseUser[]> {
  const records = await prisma.user.findMany({
    where: { status: { not: 'pendente' } },
    orderBy: { createdAt: 'desc' },
  });
  return records.map(UserFactory.fromPrismaRecord);
}

  static async findByRole(role: UserRole): Promise<BaseUser[]> {
    const records = await prisma.user.findMany({ where: { role }, orderBy: { name: 'asc' } });
    return records.map(UserFactory.fromPrismaRecord);
  }
}
