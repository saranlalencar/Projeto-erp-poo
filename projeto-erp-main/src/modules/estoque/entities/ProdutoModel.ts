import prisma from '../../../config/database';
import { BaseModel, ValidationResult, ValidationError } from '../../../core/BaseModel';

export interface ProdutoCreateData {
  nome:       string;
  preco:      number;
  quantidade: number;
  categoria?: string;
}

// ── ProdutoModel ──────────────────────────────────────────────
//
// Obrigatoriedades: nome, preco (> 0), quantidade (>= 0)
// Restrições:
//   - Remoção de estoque rejeita se saldo insuficiente
//   - Exclusão bloqueada se o produto já apareceu em alguma venda

export class ProdutoModel extends BaseModel<number> {
  nome:       string;
  preco:      number;
  quantidade: number;
  categoria:  string | null;

  constructor(data: {
    id:         number;
    nome:       string;
    preco:      number;
    quantidade: number;
    categoria?: string | null;
    createdAt:  Date;
  }) {
    super(data.id, data.createdAt);
    this.nome       = data.nome;
    this.preco      = data.preco;
    this.quantidade = data.quantidade;
    this.categoria  = data.categoria ?? null;
  }

  validate(): ValidationResult {
    const errors: string[] = [
      ...BaseModel.validateRequired(this.nome, 'Nome'),
      ...BaseModel.validatePositive(this.preco, 'Preço'),
      ...BaseModel.validateNonNegative(this.quantidade, 'Quantidade'),
    ];
    return { valid: errors.length === 0, errors };
  }

  get estaEmFalta(): boolean  { return this.quantidade === 0; }
  get estaCritico(): boolean  { return this.quantidade > 0 && this.quantidade <= 5; }

  temEstoqueSuficiente(qtd: number): boolean {
    return this.quantidade >= qtd;
  }

  async adicionarEstoque(delta: number): Promise<void> {
    if (delta <= 0) throw new ValidationError(['Delta deve ser maior que zero para entrada de estoque']);
    await prisma.produto.update({ where: { id: this.id }, data: { quantidade: { increment: delta } } });
    this.quantidade += delta;
  }

  async removerEstoque(qtd: number): Promise<void> {
    if (!this.temEstoqueSuficiente(qtd)) {
      throw Object.assign(
        new ValidationError([`Estoque insuficiente: disponível ${this.quantidade}, solicitado ${qtd}`]),
        { produto: this.nome, disponivel: this.quantidade },
      );
    }
    await prisma.produto.update({ where: { id: this.id }, data: { quantidade: { decrement: qtd } } });
    this.quantidade -= qtd;
  }

  async update(data: Partial<ProdutoCreateData>): Promise<void> {
    if (data.nome       !== undefined) this.nome       = data.nome;
    if (data.preco      !== undefined) this.preco      = data.preco;
    if (data.quantidade !== undefined) this.quantidade = data.quantidade;
    if (data.categoria  !== undefined) this.categoria  = data.categoria ?? null;

    this.assertValid();

    await prisma.produto.update({
      where: { id: this.id },
      data:  { nome: this.nome, preco: this.preco, quantidade: this.quantidade, categoria: this.categoria },
    });
  }

  async excluir(): Promise<void> {
    const itensVinculados = await prisma.itemVenda.count({ where: { produtoId: this.id } });
    if (itensVinculados > 0) {
      throw new ValidationError([`Produto aparece em ${itensVinculados} venda(s) e não pode ser excluído`]);
    }
    await prisma.produto.delete({ where: { id: this.id } });
  }

  static async create(data: ProdutoCreateData): Promise<ProdutoModel> {
    const instance = new ProdutoModel({ id: 0, ...data, createdAt: new Date() });
    instance.assertValid();

    const record = await prisma.produto.create({
      data: { nome: data.nome, preco: data.preco, quantidade: data.quantidade, categoria: data.categoria },
    });
    return new ProdutoModel(record);
  }

  static async findById(id: number): Promise<ProdutoModel | null> {
    const record = await prisma.produto.findUnique({ where: { id } });
    return record ? new ProdutoModel(record) : null;
  }

  static async findAll(filtros?: { categoria?: string; comEstoque?: boolean; busca?: string }): Promise<ProdutoModel[]> {
    const where: Record<string, unknown> = {};
    if (filtros?.categoria)  where.categoria  = filtros.categoria;
    if (filtros?.comEstoque) where.quantidade = { gt: 0 };
    if (filtros?.busca)      where.nome       = { contains: filtros.busca, mode: 'insensitive' };

    const records = await prisma.produto.findMany({ where, orderBy: { nome: 'asc' } });
    return records.map((r) => new ProdutoModel(r));
  }

  static async findEmFalta(): Promise<ProdutoModel[]> {
    const records = await prisma.produto.findMany({ where: { quantidade: 0 }, orderBy: { nome: 'asc' } });
    return records.map((r) => new ProdutoModel(r));
  }

  static async findCriticos(limite = 5): Promise<ProdutoModel[]> {
    const records = await prisma.produto.findMany({
      where:   { quantidade: { gt: 0, lte: limite } },
      orderBy: { quantidade: 'asc' },
    });
    return records.map((r) => new ProdutoModel(r));
  }

  override toJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      nome: this.nome, preco: this.preco, quantidade: this.quantidade,
      categoria: this.categoria, estaEmFalta: this.estaEmFalta, estaCritico: this.estaCritico,
    };
  }
}
