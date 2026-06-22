import { BaseModel, ValidationResult } from '../../../core/BaseModel';

// ── Tipos de domínio ─────────────────────────────────────────

export type UserStatus      = 'ativo' | 'bloqueado';
export type UserRole        = 'admin' | 'vendedor';
export type ModuloSistema   = 'usuarios' | 'clientes' | 'estoque' | 'vendas' | 'financeiro';
export type AcaoPermissao   = 'criar' | 'ler' | 'editar' | 'excluir';

// ── Contratos de permissão ───────────────────────────────────

export interface IPermissoes {
  criar:   boolean;
  ler:     boolean;
  editar:  boolean;
  excluir: boolean;
}

export type IMatrizPermissoes = Record<ModuloSistema, IPermissoes>;

// ── Matrizes por perfil (únicas fontes de verdade) ───────────

export const PERMISSOES_ADMIN: IMatrizPermissoes = {
  usuarios:   { criar: true,  ler: true,  editar: true,  excluir: true  },
  clientes:   { criar: true,  ler: true,  editar: true,  excluir: true  },
  estoque:    { criar: true,  ler: true,  editar: true,  excluir: true  },
  vendas:     { criar: true,  ler: true,  editar: true,  excluir: true  },
  financeiro: { criar: true,  ler: true,  editar: true,  excluir: true  },
};

export const PERMISSOES_VENDEDOR: IMatrizPermissoes = {
  usuarios:   { criar: false, ler: false, editar: false, excluir: false },
  clientes:   { criar: true,  ler: true,  editar: true,  excluir: false },
  estoque:    { criar: false, ler: true,  editar: false, excluir: false },
  vendas:     { criar: true,  ler: true,  editar: true,  excluir: false },
  financeiro: { criar: false, ler: true,  editar: false, excluir: false },
};

// ── DTOs ─────────────────────────────────────────────────────

export interface UserCreateData {
  name:      string;
  email:     string;
  password:  string;
  telefone?: string;
  avatar?:   string;
}

export interface UserConstructorData {
  id:        string;
  name:      string;
  email:     string;
  role:      UserRole;
  status:    UserStatus;
  avatar?:   string | null;
  telefone?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// ── BaseUser (Abstrata) ───────────────────────────────────────
//
// Encapsula campos e validações comuns aos dois perfis.
// Subclasses implementam getPermissoes() e getDescricaoPerfil()
// realizando polimorfismo sem duplicação de código.

export abstract class BaseUser extends BaseModel<string> {
  name:      string;
  email:     string;
  role:      UserRole;
  status:    UserStatus;
  avatar:    string | null;
  telefone:  string | null;
  updatedAt: Date;

  constructor(data: UserConstructorData) {
    super(data.id, data.createdAt);
    this.name      = data.name;
    this.email     = data.email;
    this.role      = data.role;
    this.status    = data.status;
    this.avatar    = data.avatar   ?? null;
    this.telefone  = data.telefone ?? null;
    this.updatedAt = data.updatedAt;
  }

  validate(): ValidationResult {
    const errors: string[] = [
      ...BaseModel.validateRequired(this.name,  'Nome'),
      ...BaseModel.validateRequired(this.email, 'E-mail'),
    ];
    if (this.email && !BaseModel.validateEmail(this.email)) {
      errors.push('E-mail em formato inválido');
    }
    if (!['ativo', 'bloqueado'].includes(this.status)) {
      errors.push('Status inválido (valores aceitos: ativo | bloqueado)');
    }
    return { valid: errors.length === 0, errors };
  }

  isActive(): boolean {
    return this.status === 'ativo';
  }

  podeAcessar(modulo: ModuloSistema, acao: AcaoPermissao): boolean {
    return this.getPermissoes()[modulo][acao];
  }

  // Polimorfismo — cada subclasse responde de forma diferente
  abstract getPermissoes(): IMatrizPermissoes;
  abstract getDescricaoPerfil(): string;

  override toJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      name:            this.name,
      email:           this.email,
      role:            this.role,
      status:          this.status,
      avatar:          this.avatar,
      telefone:        this.telefone,
      descricaoPerfil: this.getDescricaoPerfil(),
      updatedAt:       this.updatedAt,
    };
  }
}
