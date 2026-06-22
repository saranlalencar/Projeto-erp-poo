import React from 'react';

function ChevronLeft() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15,18 9,12 15,6" />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9,18 15,12 9,6" />
    </svg>
  );
}

/**
 * Collapsible dark navigation rail.
 * collapsed=false → 240px with labels
 * collapsed=true  → 64px icon-only rail
 * onToggle        → renders a collapse/expand button inside the sidebar
 */
export function Sidebar({ brand = 'VORTEX', children, footer, collapsed = false, onToggle, style, ...rest }) {
  const [hoverToggle, setHoverToggle] = React.useState(false);

  return (
    <aside
      style={{
        width: collapsed ? 'var(--sidebar-collapsed-width)' : 'var(--sidebar-width)',
        minHeight: '100%',
        background: 'var(--bg-sidebar)',
        color: 'var(--sidebar-text)',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--font-sans)',
        transition: 'width 0.22s var(--ease-standard)',
        overflow: 'hidden',
        ...style,
      }}
      {...rest}
    >
      {/* ── Header ── */}
      <div
        style={{
          height: 'var(--topbar-height)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          borderBottom: '1px solid var(--sidebar-border)',
          flexShrink: 0,
          gap: 10,
          overflow: 'hidden',
        }}
      >
        {/* Logo mark + brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, overflow: 'hidden' }}>
          <span
            style={{
              width: 30, height: 30,
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 200 200" fill="none">
              <g transform="translate(100,100)" strokeLinecap="round">
                <path d="M -60,0 A 60,60 0 1,1 0,60" stroke="#fff" strokeWidth="16" />
                <path d="M -38,0 A 38,38 0 1,1 0,38" stroke="#fff" strokeWidth="12" opacity="0.7" />
                <path d="M -19,0 A 19,19 0 1,1 0,19" stroke="#fff" strokeWidth="8" />
                <circle cx="0" cy="0" r="5" fill="#fff" />
              </g>
            </svg>
          </span>
          {!collapsed && (
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 'var(--weight-extrabold)',
                fontSize: 'var(--text-lg)',
                color: '#fff',
                letterSpacing: '-0.01em',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
              }}
            >
              {brand}
            </span>
          )}
        </div>

        {/* Toggle button — only when expanded (fits in header) */}
        {onToggle && !collapsed && (
          <button
            onClick={onToggle}
            aria-label="Recolher menu"
            title="Recolher menu"
            onMouseEnter={() => setHoverToggle(true)}
            onMouseLeave={() => setHoverToggle(false)}
            style={{
              width: 28, height: 28,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: hoverToggle ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.07)',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              color: 'rgba(255,255,255,0.6)',
              flexShrink: 0,
              transition: 'background var(--duration-fast)',
            }}
          >
            <ChevronLeft />
          </button>
        )}
      </div>

      {/* ── Navigation ── */}
      <nav
        style={{
          flex: 1,
          padding: '8px 8px',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          overflowY: 'auto',
          overflowX: 'hidden',
        }}
      >
        {/* Toggle button — when collapsed, first item in nav */}
        {onToggle && collapsed && (
          <button
            onClick={onToggle}
            aria-label="Expandir menu"
            title="Expandir menu"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              padding: '9px',
              marginBottom: 4,
              border: 'none',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(255,255,255,0.06)',
              cursor: 'pointer',
              color: 'rgba(255,255,255,0.5)',
              transition: 'background var(--duration-fast)',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.12)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
          >
            <ChevronRight />
          </button>
        )}

        {children}
      </nav>

      {/* ── Footer ── */}
      {footer && (
        <div style={{ padding: '12px 8px', borderTop: '1px solid var(--sidebar-border)', flexShrink: 0 }}>
          {footer}
        </div>
      )}
    </aside>
  );
}

/** A single navigation row inside Sidebar. Pass collapsed=true to show icon-only. */
export function SidebarItem({ icon, label, active = false, collapsed = false, onClick, style, ...rest }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button
      title={collapsed ? label : undefined}
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'flex-start',
        gap: collapsed ? 0 : 11,
        width: '100%',
        padding: '9px',
        border: 'none',
        borderRadius: 'var(--radius-md)',
        background: active
          ? 'var(--sidebar-active-bg)'
          : hover
          ? 'var(--sidebar-hover-bg)'
          : 'transparent',
        color: active ? 'var(--sidebar-text-active)' : 'var(--sidebar-text)',
        fontFamily: 'var(--font-sans)',
        fontSize: 'var(--text-base)',
        fontWeight: active ? 'var(--weight-semibold)' : 'var(--weight-medium)',
        cursor: 'pointer',
        textAlign: 'left',
        transition: 'background var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard)',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        ...style,
      }}
      {...rest}
    >
      <span style={{ display: 'flex', flexShrink: 0, color: active ? '#fff' : 'var(--slate-400)' }}>
        {icon}
      </span>
      {!collapsed && label}
    </button>
  );
}
