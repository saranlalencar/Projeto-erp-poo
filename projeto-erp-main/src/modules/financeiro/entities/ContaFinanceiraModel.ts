import prisma from '../../../config/database';
import { BaseModel, ValidationResult, ValidationError } from '../../../core/BaseModel';

export type TipoConta = 'receita' | 'despesa';

export interface ContaFinanceiraCreateData {
  tipo:        TipoConta;
  descricao:   string;
  valor:       number;
  pago?:       boolean;
  vencimento?: Date | string | null;
}

// ── ContaFinanceiraModel ──────────────────────────────────────
//
// Obrigatoriedades: tipo, descricao, valor (> 0)
// Restrições:
//   - tipo aceita apenas 'receita' | 'despesa'
//   - vencimento opcional; quando presente, estaVencida indica atraso

export class ContaFinanceiraModel extends BaseModel<number> {
  tipo:       TipoConta;
  descricao:  string;
  valor:      number;
  pago:       boolean;
  vencimento: Date | null;

  constructor(data: {
    id:          number;
    tipo:        string;
    descricao:   string;
    valor:       number;
    pago:        boolean;
    vencimento?: Date | null;
    createdAt:   Date;
  }) {
    super(data.id, data.createdAt);
    this.tipo       = data.tipo as TipoConta;
    this.descricao  = data.descricao;
    this.valor      = data.valor;
    this.pago       = data.pago;
    this.vencimento = data.vencimento ?? null;
  }

  validate(): ValidationResult {
    const errors: string[] = [
      ...BaseModel.validateRequired(this.descricao, 'Descrição'),
      ...BaseModel.validatePositive(this.valor, 'Valor'),
    ];
    if (!['receita', 'despesa'].includes(this.tipo)) {
      errors.push('Tipo deve ser receita ou despesa');
    }
    return { valid: errors.length === 0, errors };
  }

  get estaVencida(): boolean {
    return !this.pago && this.vencimento !== null && this.vencimento < new Date();
  }

  async marcarPago(pago: boolean): Promise<void> {
    await prisma.contaFinanceira.update({ where: { id: this.id }, data: { pago } });
    this.pago = pago;
  }

  async update(data: Partial<ContaFinanceiraCreateData>): Promise<void> {
    if (data.tipo       !== undefined) this.tipo       = data.tipo;
    if (data.descricao  !== undefined) this.descricao  = data.descricao;
    if (data.valor      !== undefined) this.valor      = data.valor;
    if (data.pago       !== undefined) this.pago       = data.pago;
    if (data.vencimento !== undefined) {
      this.vencimento = data.vencimento ? new Date(data.vencimento) : null;
    }
    this.assertValid();

    await prisma.contaFinanceira.update({
      where: { id: this.id },
      data: {
        tipo: this.tipo, descricao: this.descricao,
        valor: this.valor, pago: this.pago, vencimento: this.vencimento,
      },
    });
  }

  async excluir(): Promise<void> {
    await prisma.contaFinanceira.delete({ where: { id: this.id } });
  }

  static async create(data: ContaFinanceiraCreateData): Promise<ContaFinanceiraModel> {
    const venc = data.vencimento ? new Date(data.vencimento) : null;
    const instance = new ContaFinanceiraModel({
      id: 0, tipo: data.tipo, descricao: data.descricao,
      valor: data.valor, pago: data.pago ?? false,
      vencimento: venc, createdAt: new Date(),
    });
    instance.assertValid();

    const record = await prisma.contaFinanceira.create({
      data: {
        tipo: data.tipo, descricao: data.descricao,
        valor: data.valor, pago: data.pago ?? false, vencimento: venc,
      },
    });
    return new ContaFinanceiraModel(record);
  }

  static async findById(id: number): Promise<ContaFinanceiraModel | null> {
    const record = await prisma.contaFinanceira.findUnique({ where: { id } });
    return record ? new ContaFinanceiraModel(record) : null;
  }

  static async findAll(tipo?: TipoConta): Promise<ContaFinanceiraModel[]> {
    const records = await prisma.contaFinanceira.findMany({
      where:   tipo ? { tipo } : undefined,
      orderBy: { createdAt: 'desc' },
    });
    return records.map((r) => new ContaFinanceiraModel(r));
  }

  override toJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      tipo: this.tipo, descricao: this.descricao, valor: this.valor,
      pago: this.pago, vencimento: this.vencimento, estaVencida: this.estaVencida,
    };
  }
}
