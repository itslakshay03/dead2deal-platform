import React from 'react';
import { AlertTriangle } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';

/**
 * Platform settings are not stored anywhere yet.
 *
 * The prototype let an operator toggle "platform fee", "escrow auto-release" and similar
 * switches and saved them to localStorage, which changed nothing. The values the platform
 * genuinely needs are commercial terms only the client can supply, so this page lists what is
 * missing instead of offering switches that do nothing.
 */
const NEEDED = [
  { item: 'Commission percentage', why: 'The payout engine refuses to compute a payout without it.' },
  { item: 'Payout timing', why: 'When seller funds release after delivery is confirmed.' },
  { item: 'Platform GSTIN', why: 'Needed on invoices before any order can be billed.' },
  { item: 'GST verification provider', why: 'Turns a format-valid GSTIN into a verified one.' },
  { item: 'Payment gateway keys', why: 'Collection and payouts both depend on them.' },
  { item: 'Transactional email credentials', why: 'Verification and order emails cannot send without them.' },
];

export default function AdminSettingsPage() {
  return (
    <AdminLayout>
      <div style={{ padding: '24px 28px', maxWidth: 900 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>Platform settings</h1>
        <div style={{
          marginTop: 18, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 14,
          padding: '22px 24px', display: 'flex', gap: 14, alignItems: 'flex-start',
        }}>
          <AlertTriangle size={20} style={{ color: '#b45309', flexShrink: 0, marginTop: 2 }} />
          <div>
            <p style={{ margin: 0, fontWeight: 700, color: '#92400e', fontSize: 15 }}>
              Settings are not stored on the server yet
            </p>
            <p style={{ margin: '6px 0 0', color: '#92400e', fontSize: 14, lineHeight: 1.5 }}>
              The switches this page used to show saved to the browser and changed nothing on the
              platform. What the platform actually needs are commercial terms only the client can
              supply; until they arrive, the parts that depend on them refuse to run rather than
              invent a number.
            </p>
          </div>
        </div>

        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '26px 0 10px' }}>
          Waiting on the client
        </h2>
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                <th style={{ padding: '10px 16px', color: '#475569', fontWeight: 600 }}>Value</th>
                <th style={{ padding: '10px 16px', color: '#475569', fontWeight: 600 }}>Why it is needed</th>
              </tr>
            </thead>
            <tbody>
              {NEEDED.map((row) => (
                <tr key={row.item} style={{ borderTop: '1px solid #eef2f7' }}>
                  <td style={{ padding: '10px 16px', fontWeight: 600, color: '#0f172a' }}>{row.item}</td>
                  <td style={{ padding: '10px 16px', color: '#475569' }}>{row.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
