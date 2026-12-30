import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import { getPlatformSettings } from '../../services/adminService';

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

const card = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '18px 20px' };
const rowStyle = { display: 'flex', justifyContent: 'space-between', gap: 16, padding: '10px 0', borderTop: '1px solid #f1f5f9', fontSize: 13.5 };

function ValueRow({ label, value, missing }) {
  const shown = value === null || value === undefined || value === '' ? 'Not set' : value;
  return (
    <div style={rowStyle}>
      <span style={{ color: '#334155' }}>{label}</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: missing ? '#b45309' : '#0f172a' }}>
        {missing ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} style={{ color: '#059669' }} />}
        {shown}
      </span>
    </div>
  );
}

export default function AdminSettingsPage() {
  const [state, setState] = useState({ loading: true, data: null, error: '' });

  useEffect(() => {
    getPlatformSettings()
      .then((data) => setState({ loading: false, data, error: '' }))
      .catch((err) => setState({ loading: false, data: null, error: err?.message || 'Could not load settings.' }));
  }, []);

  const { data, loading, error } = state;

  return (
    <AdminLayout>
      <div style={{ padding: '24px 28px', maxWidth: 900 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>Platform settings</h1>
        {loading && <div style={{ ...card, marginTop: 18 }}>Loading settings…</div>}
        {error && <div style={{ ...card, marginTop: 18, color: '#b91c1c' }}>{error}</div>}

        {data && (
          <>
            <div style={{ ...card, marginTop: 18 }}>
              <h2 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 8px' }}>Payments</h2>
              <ValueRow label="Provider" value={data.payments?.provider} />
              <ValueRow label="Mode" value={data.payments?.mode === 'test' ? 'Test mode' : 'Live mode'} />
              <ValueRow label="Currency" value={data.payments?.currency} />
              <ValueRow
                label="Gateway keys"
                value={data.payments?.gatewayConfigured ? 'Configured' : `Missing: ${(data.payments?.missingGateway || []).join(', ')}`}
                missing={!data.payments?.gatewayConfigured}
              />
              <p style={{ margin: '12px 0 0', fontSize: 13.5, color: data.payments?.mode === 'test' ? '#92400e' : '#047857', background: data.payments?.mode === 'test' ? '#fffbeb' : '#ecfdf5', borderRadius: 10, padding: '10px 12px' }}>
                {data.payments?.note}
              </p>
            </div>

            <div style={{ ...card, marginTop: 14 }}>
              <h2 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 8px' }}>Commercial terms</h2>
              <ValueRow label="Commission percentage" value={data.policy?.commissionPercent ? `${data.policy.commissionPercent}%` : null} missing={!data.policy?.commissionPercent} />
              <ValueRow label="Payout hold (days)" value={data.policy?.payoutHoldDays} missing={!data.policy?.payoutHoldDays} />
              <ValueRow label="Platform GSTIN" value={data.policy?.gstin} missing={!data.policy?.gstin} />
              <ValueRow label="Platform legal name" value={data.policy?.legalName} missing={!data.policy?.legalName} />
              <ValueRow label="GST rate on the platform fee" value={`${data.policy?.gstRatePercent}%`} />
              {(data.policy?.missingPolicy || []).length > 0 && (
                <p style={{ margin: '12px 0 0', fontSize: 13.5, color: '#92400e', background: '#fffbeb', borderRadius: 10, padding: '10px 12px' }}>
                  These are configuration values only the client can supply. The payout engine refuses to compute a payout while they are missing, rather than pick a number nobody agreed to.
                </p>
              )}
            </div>

            <p style={{ marginTop: 14, fontSize: 12.5, color: '#94a3b8' }}>Environment: {data.environment}</p>
          </>
        )}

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
