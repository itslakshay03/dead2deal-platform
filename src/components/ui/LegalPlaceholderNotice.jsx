import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { PLACEHOLDER, PLACEHOLDER_NOTICE } from '../../content/legal';

/** Shown on every legal page until the client's own wording replaces the draft. */
export default function LegalPlaceholderNotice() {
  if (!PLACEHOLDER) return null;
  return (
    <div
      role="note"
      style={{
        display: 'flex', gap: 12, alignItems: 'flex-start', background: '#fffbeb',
        border: '1px solid #fde68a', borderRadius: 12, padding: '14px 16px', margin: '0 0 20px',
      }}
    >
      <AlertTriangle size={18} style={{ color: '#b45309', flexShrink: 0, marginTop: 2 }} />
      <div>
        <p style={{ margin: 0, fontWeight: 700, color: '#92400e', fontSize: 14 }}>{PLACEHOLDER_NOTICE.title}</p>
        <p style={{ margin: '4px 0 0', color: '#92400e', fontSize: 13.5, lineHeight: 1.5 }}>{PLACEHOLDER_NOTICE.body}</p>
      </div>
    </div>
  );
}
