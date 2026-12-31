import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ShieldCheck, Search, CheckCircle, XCircle, Clock } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import { getVerificationQueue, reviewVerification } from '../../services/companyService';
import { formatDate, formatTime, formatDateTime } from '../../utils/datetime';

/**
 * The verification queue, on real data.
 *
 * Every row here is a company that submitted a GSTIN from the seller side. The status is
 * what the platform actually stored: a well-formed number waits as PENDING until a person
 * checks it against the GST portal and records the decision.
 */
const TABS = [
  { key: 'PENDING', label: 'Pending verification' },
  { key: 'VERIFIED', label: 'Verified' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'MISMATCH', label: 'Failed checks' },
];

const STATUS_TONE = {
  PENDING: { bg: '#fef3c7', color: '#92400e', label: 'Awaiting verification' },
  VERIFIED: { bg: '#dcfce7', color: '#166534', label: 'Verified' },
  REJECTED: { bg: '#fee2e2', color: '#991b1b', label: 'Rejected' },
  MISMATCH: { bg: '#fee2e2', color: '#991b1b', label: 'Failed checksum' },
  UNVERIFIED: { bg: '#f3f4f6', color: '#374151', label: 'Not submitted' },
};

export default function AdminKYCPage() {
  const [activeTab, setActiveTab] = useState('PENDING');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState('');
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await getVerificationQueue(activeTab));
    } catch (err) {
      setError(err?.message || 'The verification queue could not be loaded.');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter((row) =>
      [row.companyName, row.gstin, row.gstinLegalName, ...(row.members || []).map((m) => m.email)]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    );
  }, [rows, search]);

  const decide = async (row, decision) => {
    // A company can be a buyer or a seller; calling a verified buyer "the seller" is wrong on the
    // one screen an operator reads right after making the decision.
    const roles = [row.role, ...(row.members || []).map((m) => m.role)].filter(Boolean).map((r) => String(r).toUpperCase());
    const party = roles.includes('BUYER') && !roles.includes('SELLER') ? 'buyer' : 'seller';
    setBusyId(row.id);
    setError('');
    setNotice('');
    try {
      await reviewVerification(row.id, { decision, note: note || undefined });
      setNotice(
        decision === 'VERIFIED'
          ? `${row.companyName} is verified. The ${party} has been told by email and in the app.`
          : `${row.companyName} was marked ${decision.toLowerCase()}. The ${party} has the reason.`
      );
      setNote('');
      await load();
      // Same queue the sidebar badge counts, so tell it to re-read now.
      window.dispatchEvent(new Event('d2d:admin-counts-changed'));
    } catch (err) {
      setError(err?.message || 'The decision could not be saved.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <AdminLayout>
      <div style={{ padding: '24px 28px', maxWidth: 1200 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShieldCheck size={20} style={{ color: '#059669' }} />
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>Business verification</h1>
        </div>
        <p style={{ color: '#6b7280', margin: '4px 0 18px', fontSize: 14 }}>
          GSTINs submitted by sellers. A well-formed number is not a verified business: check it against the
          GST portal before approving.
        </p>

        {notice && (
          <div role="status" style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#065f46', borderRadius: 10, padding: '12px 16px', marginBottom: 14, fontSize: 14 }}>
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: 10, padding: '12px 16px', marginBottom: 14, fontSize: 14 }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              style={{
                border: '1px solid ' + (activeTab === tab.key ? '#059669' : '#e5e7eb'),
                background: activeTab === tab.key ? '#ecfdf5' : '#fff',
                color: activeTab === tab.key ? '#047857' : '#374151',
                borderRadius: 999, padding: '7px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Search size={14} style={{ color: '#9ca3af' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, GSTIN or email"
              style={{ padding: '8px 12px', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 13, minWidth: 260 }}
            />
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '6px 20px 16px' }}>
          {loading && <p style={{ color: '#6b7280', fontSize: 14 }}>Loading the queue…</p>}
          {!loading && filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '34px 10px', color: '#6b7280' }}>
              <Clock size={22} style={{ color: '#9ca3af' }} />
              <p style={{ margin: '8px 0 0', fontSize: 14 }}>Nothing in this state right now.</p>
            </div>
          )}
          {!loading && filtered.map((row) => {
            const tone = STATUS_TONE[row.gstinStatus] || STATUS_TONE.UNVERIFIED;
            return (
              <div key={row.id} style={{ borderTop: '1px solid #f3f4f6', padding: '14px 0', display: 'grid', gridTemplateColumns: '1.6fr 1.2fr 1fr auto', gap: 16, alignItems: 'center' }}>
                <div>
                  <p style={{ margin: 0, fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{row.companyName}</p>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: '#6b7280' }}>
                    {(row.members || []).map((m) => m.email).join(', ') || 'No member on record'}
                  </p>
                </div>
                <div>
                  <p style={{ margin: 0, fontFamily: 'monospace', fontSize: 13, color: '#111827' }}>{row.gstin || '—'}</p>
                  <p style={{ margin: '2px 0 0', fontSize: 12, color: '#6b7280' }}>{row.gstinLegalName || 'No legal name submitted'}</p>
                </div>
                <div>
                  <span style={{ background: tone.bg, color: tone.color, borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 700 }}>
                    {tone.label}
                  </span>
                  <p style={{ margin: '4px 0 0', fontSize: 11, color: '#9ca3af' }}>
                    {row.gstinCheckedAt ? formatDateTime(row.gstinCheckedAt) : 'not checked yet'}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" onClick={() => decide(row, 'VERIFIED')} disabled={busyId === row.id}
                    style={{ border: '1px solid #059669', background: '#047857', color: '#fff', borderRadius: 8, padding: '6px 12px', fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                    <CheckCircle size={13} /> Verify
                  </button>
                  <button type="button" onClick={() => decide(row, 'REJECTED')} disabled={busyId === row.id}
                    style={{ border: '1px solid #e5e7eb', background: '#fff', color: '#b91c1c', borderRadius: 8, padding: '6px 12px', fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                    <XCircle size={13} /> Reject
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 14, display: 'flex', gap: 10, alignItems: 'center' }}>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason (shown to the seller when you reject)"
            style={{ flex: 1, padding: '9px 12px', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 13 }}
          />
          <span style={{ fontSize: 12, color: '#9ca3af' }}>Applies to the next decision you make.</span>
        </div>
      </div>
    </AdminLayout>
  );
}
