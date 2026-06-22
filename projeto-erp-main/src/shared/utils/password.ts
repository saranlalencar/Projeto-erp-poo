export function gerarSenhaTemporaria(): string {
  const lower  = 'abcdefghjkmnpqrstuvwxyz';
  const upper  = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  const digits = '23456789';
  const all    = lower + upper + digits;
  const pick   = (s: string) => s[Math.floor(Math.random() * s.length)];
  let pass = pick(upper) + pick(lower) + pick(digits) + '!';
  for (let i = 0; i < 6; i++) pass += pick(all);
  return pass.split('').sort(() => Math.random() - 0.5).join('');
}
