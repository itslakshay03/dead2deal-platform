import React from 'react';
import { AlertTriangle } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';

/**
 * Disputes are not built yet, and this page says so.
 *
 * The prototype listed disputes between named companies with amounts and outcomes. None of
 * that exists in the platform: there is no dispute record, no raise-dispute flow and no
 * resolution state. Showing invented cases to an operations team is worse than showing
 * nothing, so this is an honest empty state until the feature is built.
 */
export default function AdminDisputesPage() {
  return (
    <AdminLayout>
      <div style={{ padding: '24px 28px', maxWidth: 900 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>Disputes</h1>
        <div style={{
          marginTop: 18, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 14,
          padding: '22px 24px', display: 'flex', gap: 14, alignItems: 'flex-start',
        }}>
          <AlertTriangle size={20} style={{ color: '#b45309', flexShrink: 0, marginTop: 2 }} />
          <div>
            <p style={{ margin: 0, fontWeight: 700, color: '#92400e', fontSize: 15 }}>
              Disputes are not part of the platform yet
            </p>
            <p style={{ margin: '6px 0 0', color: '#92400e', fontSize: 14, lineHeight: 1.5 }}>
              There is no way for a buyer to raise a dispute, no record of one, and no resolution
              state. Nothing is listed here because nothing exists to list. Until this is built,
              a problem with an order is handled by the buyer and seller directly, with the
              platform holding the funds until delivery is confirmed.
            </p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
