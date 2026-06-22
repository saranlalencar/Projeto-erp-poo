import { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Sidebar, SidebarItem, Topbar, Avatar, Button, Icon } from '../design-system/components';
import { ProfileDropdown } from './ProfileDropdown';
import { NotificationDropdown } from './NotificationDropdown';

const SIDEBAR_W  = 240;
const COLLAPSED_W = 64;

const NAV = [
  { to: '/dashboard',  icon: 'dashboard', label: 'Dashboard',  crumb: 'Visão Geral',   roles: ['admin', 'manager', 'user', 'vendedor'] },
  { to: '/clientes',   icon: 'users',     label: 'Clientes',   crumb: 'Cadastros',     roles: ['admin', 'manager', 'user', 'vendedor'] },
  { to: '/estoque',    icon: 'package',   label: 'Estoque',    crumb: 'Cadastros',     roles: ['admin', 'manager', 'user', 'vendedor'] },
  { to: '/vendas',     icon: 'cart',      label: 'Vendas',     crumb: 'Operações',     roles: ['admin', 'manager', 'user', 'vendedor'] },
  { to: '/financeiro', icon: 'wallet',    label: 'Financeiro', crumb: 'Operações',     roles: ['admin', 'manager'] },
  { to: '/usuarios',   icon: 'shield',    label: 'Usuários',   crumb: 'Administração', roles: ['admin'] },
];

const PAGE_OVERRIDES: Record<string, { label: string; crumb: string }> = {
  '/meu-perfil':    { label: 'Meu Perfil',    crumb: 'Conta' },
  '/sem-permissao': { label: 'Sem Permissão', crumb: 'Sistema' },
};

function readCollapsed(): boolean {
  try { return localStorage.getItem('vtx_sidebar_collapsed') === '1'; } catch { return false; }
}

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState<boolean>(readCollapsed);

  function toggle() {
    setCollapsed((c) => {
      const next = !c;
      try { localStorage.setItem('vtx_sidebar_collapsed', next ? '1' : '0'); } catch { /* ignore */ }
      return next;
    });
  }

  const navFiltrado = NAV.filter((n) => n.roles.includes(user?.role ?? ''));

  const current = PAGE_OVERRIDES[pathname]
    ?? NAV.find((n) => pathname.startsWith(n.to))
    ?? NAV[0];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)' }}>

      {/* ── Sidebar ─────────────────────────────────── */}
      <Sidebar
        brand="VORTEX"
        collapsed={collapsed}
        onToggle={toggle}
        style={{ position: 'fixed', left: 0, top: 0, height: '100vh', zIndex: 50 }}
        footer={
          collapsed ? (
            <button
              type="button"
              title="Sair"
              onClick={() => { logout(); navigate('/login'); }}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                padding: 9, border: 'none', borderRadius: 'var(--radius-md)',
                background: 'transparent', cursor: 'pointer', color: '#fca5a5',
              }}
            >
              <Icon name="logout" size={18} />
            </button>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 8px 12px' }}>
                <Avatar name={user?.name ?? 'Usuário'} size="sm" />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {user?.name}
                  </div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--slate-400)' }}>{user?.role}</div>
                </div>
              </div>
              <Button
                variant="ghost"
                fullWidth
                leadingIcon={<Icon name="logout" size={16} />}
                style={{ color: '#fca5a5', justifyContent: 'flex-start' }}
                onClick={() => { logout(); navigate('/login'); }}
              >
                Sair
              </Button>
            </div>
          )
        }
      >
        {navFiltrado.map((n) => (
          <NavLink key={n.to} to={n.to} style={{ textDecoration: 'none' }}>
            {({ isActive }) => (
              <SidebarItem
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                icon={<Icon name={n.icon as any} size={18} />}
                label={n.label}
                active={isActive}
                collapsed={collapsed}
              />
            )}
          </NavLink>
        ))}
      </Sidebar>

      {/* ── Main area ───────────────────────────────── */}
      <div
        style={{
          marginLeft: collapsed ? COLLAPSED_W : SIDEBAR_W,
          transition: 'margin-left 0.22s var(--ease-standard)',
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
        }}
      >
        {/* Topbar */}
        <div style={{ position: 'sticky', top: 0, zIndex: 40 }}>
          <Topbar
            breadcrumb={current.crumb}
            title={current.label}
            actions={
              <>
                <NotificationDropdown />
                <div style={{ width: 1, height: 24, background: 'var(--border-default)', margin: '0 4px' }} />
                <ProfileDropdown />
              </>
            }
          />
        </div>

        {/* Page content — centralizado */}
        <main style={{ flex: 1, padding: 'var(--content-padding)', minWidth: 0 }}>
          <div style={{ maxWidth: 'var(--content-max)', margin: '0 auto' }}>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
