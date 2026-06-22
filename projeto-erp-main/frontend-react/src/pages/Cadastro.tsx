import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Input, Button, Icon } from '../design-system/components';
import { AuthShell, Alert, Spinner } from '../components/auth/AuthKit';

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

const selectStyle: React.CSSProperties = {
  width: '100%', padding: '9px 12px',
  border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-md)',
  fontSize: 'var(--text-base)', fontFamily: 'var(--font-sans)', background: '#fff',
  color: 'var(--text-body)',
};

export function Cadastro() {
  const navigate = useNavigate();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [conf, setConf] = useState('');
  const [perfilDesejado, setPerfilDesejado] = useState<'admin' | 'vendedor'>('vendedor');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGlobal, setErroGlobal] = useState('');
  const [loading, setLoading] = useState(false);

  function clearErro(campo: string) {
    setErros((p) => p[campo] ? { ...p, [campo]: '' } : p);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErroGlobal('');
    const ne: Record<string, string> = {};
    if (!nome.trim()) ne.nome = 'Informe seu nome completo.';
    if (!email.trim()) ne.email = 'Informe seu e-mail.';
    else if (!isEmail(email)) ne.email = 'E-mail inválido.';
    if (!senha) ne.senha = 'Crie uma senha.';
    else if (senha.length < 8) ne.senha = 'A senha deve ter no mínimo 8 caracteres.';
    if (!conf) ne.conf = 'Confirme a senha.';
    else if (senha && conf !== senha) ne.conf = 'As senhas não coincidem.';
    setErros(ne);
    if (Object.keys(ne).length) return;

    setLoading(true);
    try {
      const res = await fetch('http://localhost:3000/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: nome, email, password: senha, role: perfilDesejado }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.error === 'email_em_uso') setErroGlobal('Este e-mail já está cadastrado.');
        else setErroGlobal('Erro ao criar conta. Tente novamente.');
        setLoading(false);
        return;
      }

      navigate('/aguardando-aprovacao', { state: { email } });
    } catch {
      setErroGlobal('Erro de conexão. Verifique se o servidor está online.');
    }
    setLoading(false);
  }

  const temCampoVazio = Object.values(erros).some(Boolean);
  const temSenhasDif = erros.conf === 'As senhas não coincidem.';

  return (
    <AuthShell
      title="Criar conta"
      subtitle="Solicite acesso ao VORTEX ERP"
      footer={<>Já tem conta? <Link to="/login" style={{ fontWeight: 600, color: 'var(--color-primary)', textDecoration: 'none' }}>Entrar</Link></>}
    >
      <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {erroGlobal && <Alert tone="danger">{erroGlobal}</Alert>}
        {!erroGlobal && temSenhasDif && <Alert tone="danger">As senhas não coincidem. Verifique e tente novamente.</Alert>}
        {!erroGlobal && !temSenhasDif && temCampoVazio && <Alert tone="warning">Preencha os campos destacados para continuar.</Alert>}

        <Input
          label="Nome completo" value={nome}
          onChange={(e) => { setNome(e.target.value); clearErro('nome'); }}
          placeholder="Seu nome"
          error={erros.nome}
        />
        <Input
          label="E-mail" type="email" value={email}
          onChange={(e) => { setEmail(e.target.value); clearErro('email'); }}
          leadingIcon={<Icon name="mail" size={16} />}
          placeholder="voce@empresa.com"
          error={erros.email}
        />
        <Input
          label="Senha" type="password" value={senha}
          onChange={(e) => { setSenha(e.target.value); clearErro('senha'); }}
          placeholder="Mínimo 8 caracteres"
          hint={erros.senha ? undefined : 'Use letras, números e um símbolo.'}
          error={erros.senha}
        />
        <Input
          label="Confirmar senha" type="password" value={conf}
          onChange={(e) => { setConf(e.target.value); clearErro('conf'); }}
          placeholder="Repita a senha"
          error={erros.conf}
        />

        <div>
          <label style={{ display: 'block', marginBottom: 5, fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--text-body)' }}>
            Perfil desejado
          </label>
          <select
            value={perfilDesejado}
            onChange={(e) => setPerfilDesejado(e.target.value as 'admin' | 'vendedor')}
            style={selectStyle}
          >
            <option value="vendedor">Vendedor</option>
            <option value="admin">Administrador</option>
          </select>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', marginTop: 6 }}>
            Sua solicitação será analisada por um administrador antes da liberação do acesso.
          </p>
        </div>

        <Button type="submit" fullWidth size="lg" disabled={loading}
          leadingIcon={loading ? <Spinner size={17} color="#fff" /> : undefined}>
          {loading ? 'Enviando solicitação...' : 'Solicitar acesso'}
        </Button>
      </form>
    </AuthShell>
  );
}