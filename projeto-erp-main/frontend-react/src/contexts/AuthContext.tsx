import { createContext, useContext, useState, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { api } from '../api/client';

export type Role = 'admin' | 'vendedor';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: string;
  avatar: string | null;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  can: (module: string, action: string) => boolean;
}

const PERMISSIONS: Record<Role, Record<string, string[]>> = {
  admin: {
    users:      ['view', 'create', 'edit', 'delete', 'block'],
    clientes:   ['view', 'create', 'edit', 'delete'],
    estoque:    ['view', 'create', 'edit', 'delete'],
    vendas:     ['view', 'create', 'edit', 'delete'],
    financeiro: ['view', 'create', 'edit', 'delete'],
  },
  vendedor: {
    clientes:   ['view', 'create'],
    estoque:    ['view'],
    vendas:     ['view', 'create'],
    financeiro: ['view'],
  },
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  // Ref para evitar double-redirect em modo StrictMode
  const pendingRedirect = useRef(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'PASSWORD_RECOVERY') return;

      if (session?.user) {
        const su = session.user;
        const metaRole = su.user_metadata?.role as Role | undefined;

        // Seta estado provisório imediatamente (evita tela em branco)
        setUser({
          id: su.id,
          name: (su.user_metadata?.name as string) || su.email?.split('@')[0] || 'Usuário',
          email: su.email!,
          role: metaRole ?? 'vendedor',
          status: 'ativo',
          avatar: null,
        });
        setLoading(false);

        // Valida o usuário no backend (checa status pendente/bloqueado)
        try {
          const userData = await api.get<User>('/auth/me');
          setUser(userData);

          // Se o backend retornou status pendente, força logout e redireciona
          if (userData.status === 'pendente') {
            await supabase.auth.signOut();
            setUser(null);
            if (!pendingRedirect.current) {
              pendingRedirect.current = true;
              window.location.href = '/aguardando-aprovacao';
            }
          }
        } catch (err: unknown) {
          // Backend retornou 403 com código conta_pendente ou conta_bloqueada
          const error = err as { status?: number; code?: string; message?: string };

          if (error?.status === 403) {
            await supabase.auth.signOut();
            setUser(null);

            if (!pendingRedirect.current) {
              pendingRedirect.current = true;
              if (error?.code === 'conta_bloqueada') {
                // Redireciona para login com mensagem de bloqueio
                window.location.href = '/login?erro=bloqueado';
              } else {
                // conta_pendente ou qualquer outro 403
                window.location.href = '/aguardando-aprovacao';
              }
            }
          }
          // Qualquer outro erro (rede, 500): mantém estado provisório do Supabase
        }
      } else {
        pendingRedirect.current = false;
        setUser(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function login(
    email: string,
    password: string,
    remember = true,
  ): Promise<{ success: boolean; error?: string }> {
    // A flag precisa ser definida ANTES do signIn, pois o Supabase
    // já escreve o token no storage durante a própria chamada de login.
    if (!remember) {
      sessionStorage.setItem('vtx_no_persist', '1');
    } else {
      sessionStorage.removeItem('vtx_no_persist');
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      sessionStorage.removeItem('vtx_no_persist');
      if (error.message.includes('Email not confirmed'))
        return { success: false, error: 'email_nao_verificado' };
      return { success: false, error: 'credenciais_invalidas' };
    }

    // O onAuthStateChange acima cuida do redirecionamento para /aguardando-aprovacao
    // se o usuário estiver pendente. Aqui retornamos success: true e deixamos o
    // fluxo normal seguir — se for pendente, o redirect vai acontecer automaticamente.
    return { success: true };
  }

  function logout() {
    supabase.auth.signOut();
    sessionStorage.removeItem('vtx_no_persist');
    pendingRedirect.current = false;
    setUser(null);
  }

  function can(module: string, action: string): boolean {
    if (!user) return false;
    return PERMISSIONS[user.role]?.[module]?.includes(action) ?? false;
  }

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, loading, login, logout, can }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}