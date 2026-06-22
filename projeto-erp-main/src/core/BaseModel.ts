// ── Contratos ────────────────────────────────────────────────

export interface ValidationResult {
  valid:  boolean;
  errors: string[];
}

// ── Erro de validação tipado ─────────────────────────────────

export class ValidationError extends Error {
  readonly errors: string[];

  constructor(errors: string[]) {
    super(`Validação falhou: ${errors.join('; ')}`);
    this.name   = 'ValidationError';
    this.errors = errors;
  }
}

// ── Classe base abstrata ─────────────────────────────────────
//
// TId permite string (UUID para User) ou number (autoincrement
// para Cliente, Produto, ContaFinanceira, etc.).

export abstract class BaseModel<TId = number> {
  readonly id:        TId;
  readonly createdAt: Date;

  constructor(id: TId, createdAt: Date) {
    this.id        = id;
    this.createdAt = createdAt;
  }

  abstract validate(): ValidationResult;

  protected assertValid(): void {
    const result = this.validate();
    if (!result.valid) throw new ValidationError(result.errors);
  }

  toJSON(): Record<string, unknown> {
    return { id: this.id, createdAt: this.createdAt };
  }

  // ── Helpers de validação reutilizáveis ───────────────────

  static validateEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  }

  static validateRequired(value: string | null | undefined, field: string): string[] {
    return !value || value.trim() === '' ? [`${field} é obrigatório`] : [];
  }

  static validatePositive(value: number, field: string): string[] {
    return value <= 0 ? [`${field} deve ser maior que zero`] : [];
  }

  static validateNonNegative(value: number, field: string): string[] {
    return value < 0 ? [`${field} não pode ser negativo`] : [];
  }
}
