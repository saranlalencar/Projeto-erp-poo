export function maskCpfCnpj(value: string): string {
  // Remove tudo que não for número
  const digits = value.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 11) {
    // CPF: 000.000.000-00
    return digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  } else {
    // CNPJ: 00.000.000/0000-00
    return digits
      .replace(/(\d{2})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1/$2')
      .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
  }
}

/**
 * Valida se o CPF/CNPJ está completo (11 ou 14 dígitos).
 * Não valida dígitos verificadores, apenas o tamanho — campo pode ficar
 * em branco, mas se preenchido precisa estar no formato completo.
 */
export function isValidCpfCnpj(value: string): boolean {
  if (!value.trim()) return true; // campo opcional: vazio é válido
  const digits = value.replace(/\D/g, '');
  return digits.length === 11 || digits.length === 14;
}