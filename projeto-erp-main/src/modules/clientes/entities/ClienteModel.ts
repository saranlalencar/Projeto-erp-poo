import prisma from '../../../config/database';
import { BaseModel, ValidationResult, ValidationError } from '../../../core/BaseModel';

export interface ClienteCreateData {
  nome:      string;
  email:     string;
  telefone?: string;
  cpfCnpj?:  string;
}

// ── ClienteModel ──────────────────────────────────────────────
//
// Obrigatoriedades: nome, email
// Restrições:
//   - E-mail único (garantido pelo banco)
//   - CPF (11 dígitos) ou CNPJ (14 dígitos) quando informado
//   - Exclusão bloqueada se existirem vendas vinculadas

export class ClienteModel extends BaseModel<number> {
  nome:     string;
  email:    string;
  telefone: string | null;
  cpfCnpj:  string | null;

  constructor(data: {
    id:        number;
    nome:      string;
    email:     string;
    telefone?: string | null;
    cpfCnpj?:  string | null;
    createdAt: Date;
  }) {
    super(data.id, data.createdAt);
    this.nome     = data.nome;
    this.email    = data.email;
    this.telefone = data.telefone ?? null;
    this.cpfCnpj  = data.cpfCnpj  ?? null;
  }

  validate(): ValidationResult {
    const errors: string[] = [
      ...BaseModel.validateRequired(this.nome,  'Nome'),
      ...BaseModel.validateRequired(this.email, 'E-mail'),
    ];
    if (this.email && !BaseModel.validateEmail(this.email)) {
      errors.push('E-mail em formato inválido');
    }
    if (this.cpfCnpj && !ClienteModel.validarCpfCnpj(this.cpfCnpj)) {
      errors.push('CPF deve ter 11 dígitos ou CNPJ deve ter 14 dígitos');
    }
    return { valid: errors.length === 0, errors };
  }

  static validarCpfCnpj(doc: string): boolean {
    const apenas = doc.replace(/\D/g, '');
    return apenas.length === 11 || apenas.length === 14;
  }

  async update(data: Partial<ClienteCreateData>): Promise<void> {
    if (data.nome     !== undefined) this.nome     = data.nome;
    if (data.email    !== undefined) this.email    = data.email;
    if (data.telefone !== undefined) this.telefone = data.telefone ?? null;
    if (data.cpfCnpj  !== undefined) this.cpfCnpj  = data.cpfCnpj  ?? null;

    this.assertValid();

    await prisma.cliente.update({
      where: { id: this.id },
      data:  { nome: this.nome, email: this.email, telefone: this.telefone, cpfCnpj: this.cpfCnpj },
    });
  }

  async excluir(): Promise<void> {
    const vinculadas = await prisma.venda.count({ where: { clienteId: this.id } });
    if (vinculadas > 0) {
      throw new ValidationError([`Cliente possui ${vinculadas} venda(s) e não pode ser excluído`]);
    }
    await prisma.cliente.delete({ where: { id: this.id } });
  }

  static async create(data: ClienteCreateData): Promise<ClienteModel> {
    const instance = new ClienteModel({ id: 0, ...data, createdAt: new Date() });
    instance.assertValid();

    const record = await prisma.cliente.create({
      data: { nome: data.nome, email: data.email, telefone: data.telefone, cpfCnpj: data.cpfCnpj },
    });
    return new ClienteModel(record);
  }

  static async findById(id: number): Promise<ClienteModel | null> {
    const record = await prisma.cliente.findUnique({ where: { id } });
    return record ? new ClienteModel(record) : null;
  }

  static async findAll(busca?: string): Promise<ClienteModel[]> {
    const records = await prisma.cliente.findMany({
      where: busca
        ? { OR: [{ nome:  { contains: busca, mode: 'insensitive' } },
                 { email: { contains: busca, mode: 'insensitive' } }] }
        : undefined,
      orderBy: { nome: 'asc' },
    });
    return records.map((r) => new ClienteModel(r));
  }

  override toJSON(): Record<string, unknown> {
    return { ...super.toJSON(), nome: this.nome, email: this.email, telefone: this.telefone, cpfCnpj: this.cpfCnpj };
  }
}
