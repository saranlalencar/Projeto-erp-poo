import prisma from '../../../config/database';

export interface Notificacao {
  id:        string;
  tipo:      'danger' | 'warning' | 'info';
  titulo:    string;
  descricao: string;
  rota:      string;
  icone:     string;
}

// ── NotificacaoService ────────────────────────────────────────
//
// Centraliza a geração de alertas por perfil.
// Cada método privado é responsável por um tipo de alerta,
// facilitando a adição de novos sem modificar os demais.

export class NotificacaoService {
  private static async alertasAdmin(): Promise<Notificacao[]> {
    const agora   = new Date();
    const em7Dias = new Date(agora.getTime() + 7 * 24 * 60 * 60 * 1000);
    const notifs: Notificacao[] = [];

    const contasVencidas = await prisma.contaFinanceira.count({
      where: { pago: false, vencimento: { lt: agora } },
    });
    if (contasVencidas > 0) {
      notifs.push({
        id: 'contas-vencidas', tipo: 'danger',
        titulo: `${contasVencidas} conta${contasVencidas > 1 ? 's' : ''} vencida${contasVencidas > 1 ? 's' : ''}`,
        descricao: 'Contas financeiras em atraso — ação urgente',
        rota: '/financeiro', icone: 'wallet',
      });
    }

    const contasAVencer = await prisma.contaFinanceira.count({
      where: { pago: false, vencimento: { gte: agora, lte: em7Dias } },
    });
    if (contasAVencer > 0) {
      notifs.push({
        id: 'contas-a-vencer', tipo: 'warning',
        titulo: `${contasAVencer} conta${contasAVencer > 1 ? 's' : ''} a vencer`,
        descricao: 'Vencem nos próximos 7 dias',
        rota: '/financeiro', icone: 'wallet',
      });
    }

    const usuariosBloqueados = await prisma.user.count({ where: { status: 'bloqueado' } });
    if (usuariosBloqueados > 0) {
      notifs.push({
        id: 'usuarios-bloqueados', tipo: 'warning',
        titulo: `${usuariosBloqueados} usuário${usuariosBloqueados > 1 ? 's' : ''} bloqueado${usuariosBloqueados > 1 ? 's' : ''}`,
        descricao: 'Aguardando reativação pelo administrador',
        rota: '/usuarios', icone: 'shield',
      });
    }

    const semEstoque = await prisma.produto.count({ where: { quantidade: 0 } });
    if (semEstoque > 0) {
      notifs.push({
        id: 'estoque-zerado', tipo: 'danger',
        titulo: `${semEstoque} produto${semEstoque > 1 ? 's' : ''} sem estoque`,
        descricao: 'Reposição urgente necessária',
        rota: '/estoque', icone: 'package',
      });
    }

    const estoqueBaixo = await prisma.produto.count({ where: { quantidade: { gt: 0, lte: 5 } } });
    if (estoqueBaixo > 0) {
      notifs.push({
        id: 'estoque-critico', tipo: 'warning',
        titulo: `${estoqueBaixo} produto${estoqueBaixo > 1 ? 's' : ''} com estoque crítico`,
        descricao: 'Menos de 5 unidades restantes',
        rota: '/estoque', icone: 'package',
      });
    }

    return notifs;
  }

  private static async alertasVendedor(): Promise<Notificacao[]> {
    const notifs: Notificacao[] = [];

    const vendasAbertas = await prisma.venda.count({ where: { status: 'aberto' } });
    if (vendasAbertas > 0) {
      notifs.push({
        id: 'vendas-abertas', tipo: 'info',
        titulo: `${vendasAbertas} venda${vendasAbertas > 1 ? 's' : ''} em aberto`,
        descricao: 'Aguardando início do atendimento',
        rota: '/vendas', icone: 'cart',
      });
    }

    const emAndamento = await prisma.venda.count({ where: { status: 'em_andamento' } });
    if (emAndamento > 0) {
      notifs.push({
        id: 'vendas-andamento', tipo: 'warning',
        titulo: `${emAndamento} venda${emAndamento > 1 ? 's' : ''} em andamento`,
        descricao: 'Aguardando conclusão',
        rota: '/vendas', icone: 'cart',
      });
    }

    const semEstoque = await prisma.produto.count({ where: { quantidade: 0 } });
    if (semEstoque > 0) {
      notifs.push({
        id: 'produtos-esgotados', tipo: 'warning',
        titulo: `${semEstoque} produto${semEstoque > 1 ? 's' : ''} esgotado${semEstoque > 1 ? 's' : ''}`,
        descricao: 'Indisponível para venda no momento',
        rota: '/estoque', icone: 'package',
      });
    }

    const estoqueCritico = await prisma.produto.count({ where: { quantidade: { gt: 0, lte: 5 } } });
    if (estoqueCritico > 0) {
      notifs.push({
        id: 'estoque-critico-vendedor', tipo: 'warning',
        titulo: `${estoqueCritico} produto${estoqueCritico > 1 ? 's' : ''} com estoque crítico`,
        descricao: 'Menos de 5 unidades disponíveis para venda',
        rota: '/estoque', icone: 'package',
      });
    }

    return notifs;
  }

  static async buscarPorRole(role: string): Promise<Notificacao[]> {
    if (role === 'admin')    return NotificacaoService.alertasAdmin();
    if (role === 'vendedor') return NotificacaoService.alertasVendedor();
    return [];
  }
}
