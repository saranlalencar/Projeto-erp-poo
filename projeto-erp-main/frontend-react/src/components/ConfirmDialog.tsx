import { Modal, Button } from '../design-system/components';

interface Props {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const DANGER_RE = /^(excluir|apagar|deletar|remover)$/i;

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Voltar',
  onConfirm,
  onCancel,
}: Props) {
  const isDanger = DANGER_RE.test(confirmLabel);
  const resolvedTitle = title ?? (isDanger ? 'Confirmar exclusão' : 'Confirmar ação');

  return (
    <Modal
      open={open}
      title={resolvedTitle}
      onClose={onCancel}
      width={420}
      footer={
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <Button variant="ghost" onClick={onCancel}>{cancelLabel}</Button>
          <Button variant={isDanger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      {isDanger ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 52,
            height: 52,
            borderRadius: '50%',
            background: 'var(--danger-bg)',
            margin: '0 auto 4px',
            flexShrink: 0,
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
              stroke="var(--danger-text)" strokeWidth="2.2"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>
          <p style={{
            color: 'var(--text-body)',
            fontSize: 'var(--text-sm)',
            lineHeight: 1.7,
            margin: 0,
            textAlign: 'center',
          }}>
            {message}
          </p>
        </div>
      ) : (
        <p style={{ color: 'var(--text-body)', fontSize: 'var(--text-sm)', lineHeight: 1.7, margin: 0 }}>
          {message}
        </p>
      )}
    </Modal>
  );
}
