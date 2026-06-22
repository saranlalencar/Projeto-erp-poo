import prisma from '../../../config/database';

export class ItemVendaModel {
  id:         number;
  vendaId:    number;
  produtoId:  number;
  quantidade: number;
  precoUnit:  number;

  constructor(data: {
    id: number; vendaId: number; produtoId: number; quantidade: number; precoUnit: number;
  }) {
    this.id         = data.id;
    this.vendaId    = data.vendaId;
    this.produtoId  = data.produtoId;
    this.quantidade = data.quantidade;
    this.precoUnit  = data.precoUnit;
  }

  calcSubtotal(): number {
    return this.quantidade * this.precoUnit;
  }

  async validateEstoque(): Promise<boolean> {
    const produto = await prisma.produto.findUnique({ where: { id: this.produtoId } });
    return produto !== null && produto.quantidade >= this.quantidade;
  }
}
