import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import { listDisputes, resolveDispute } from '../../services/disputeService';

/**
 * Disputes, as they are recorded on the platform.
 *
 * A buyer or seller raises one against an order, it freezes the money until an admin resolves
 * it, and the resolution is written down. This page lists what exists; when nothing exists it
 * says so rather than showing sample cases.
 */
const card = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '18px 20px' };

const OUTCOMES = [
  { value: 'REFUND_BUYER', label: 'Refund the buyer' },
  { value: 'RELEASE_TO_SELLER', label: 'Release to the seller' },
  { value: 'NO_ACTION', label: 'No money movement' },
];

const when = (v) => (v ? new Date(v).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');

export default function AdminDisputesPage() {
  const [state, setState] = useState({ loading: true, disputes: [], error: '' });
  const [filter, setFilter] = useState('OPEN');
  const [draft, setDraft] = useState({});
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const disputes = await listDisputes(filter ? { status: filter } : {});
      setState({ loading: false, disputes, error: '' });
    } catch (err) {
      setState({ loading: false, disputes: [], error: err?.message || 'Could not load disputes.' });
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const resolve = async (id) => {
    const entry = draft[id] || {};
    if (!entry.outcome || !entry.resolution) {
      setNotice('Pick an outcome and write the resolution note before saving.');
      return;
    }
    try {
      await resolveDispute(id, entry);
      setNotice('Resolution recorded.');
      setDraft((d) => ({ ...d, [id]: {} }));
      load();
      // The sidebar badge reads the same queue, so it is told to re-read it now.
      window.dispatchEvent(new Event('d2d:admin-counts-changed'));
    } catch (err) {
      setNotice(err?.message || 'Could not save the resolution.');
    }
  };

  return (
    <AdminLayout>
      <div style={{ padding: '24px 28px', maxWidth: 1080 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>Disputes</h1>
        <p style={{ margin: '6px 0 18px', color: '#475569', fontSize: 14 }}>
          A dispute is raised by the buyer or the seller on an order. While it is open the platform
          will not release funds to the seller, and only an admin can close it.
        </p>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {[{ v: 'OPEN', l: 'Open' }, { v: '', l: 'All' }, { v: 'RESOLVED', l: 'Resolved' }].map((tab) => (
            <button
              key={tab.v || 'all'}
              type="button"
              onClick={() => setFilter(tab.v)}
              style={{
                padding: '7px 14px', borderRadius: 999, cursor: 'pointer', fontSize: 13, fontWeight: 700,
                border: filter === tab.v ? '1px solid #059669' : '1px solid #e2e8f0',
                background: filter === tab.v ? '#ecfdf5' : '#fff', color: filter === tab.v ? '#047857' : '#334155',
              }}
            >
              {tab.l}
            </button>
          ))}
        </div>

        {notice && <p style={{ color: '#047857', fontSize: 13, marginBottom: 12 }}>{notice}</p>}
        {state.error && <p style={{ color: '#b91c1c', fontSize: 13, marginBottom: 12 }}>{state.error}</p>}

        {state.loading ? (
          <div style={card}>Loading disputes…</div>
        ) : state.disputes.length === 0 ? (
          <div style={{ ...card, display: 'flex', gap: 14, alignItems: 'flex-start', background: '#f8fafc' }}>
            <AlertTriangle size={20} style={{ color: '#64748b', flexShrink: 0, marginTop: 2 }} />
            <div>
              <p style={{ margin: 0, fontWeight: 700, color: '#0f172a', fontSize: 15 }}>
                {filter === 'OPEN' ? 'No open disputes' : 'No disputes recorded'}
              </p>
              <p style={{ margin: '6px 0 0', color: '#475569', fontSize: 14, lineHeight: 1.5 }}>
                Nothing is listed here because nobody has raised a dispute on an order. When one is
                raised it appears here with the order, the reason and who raised it.
              </p>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {state.disputes.map((d) => (
              <div key={d.id} style={card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontFamily: 'monospace', fontSize: 12, color: '#64748b' }}>Order #{String(d.orderId).slice(0, 8)}</div>
                    <div style={{ fontWeight: 700, fontSize: 15, marginTop: 2 }}>{d.reason}</div>
                    <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>Raised {when(d.createdAt)}</div>
                  </div>
                  <span style={{
                    alignSelf: 'flex-start', padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700,
                    background: d.status === 'RESOLVED' ? '#ecfdf5' : '#fef3c7',
                    color: d.status === 'RESOLVED' ? '#047857' : '#92400e',
                  }}>
                    {d.status === 'RESOLVED' ? 'Resolved' : d.status === 'UNDER_REVIEW' ? 'Under review' : 'Open'}
                  </span>
                </div>

                {d.description && <p style={{ margin: '10px 0 0', fontSize: 14, color: '#334155' }}>{d.description}</p>}

                {d.status === 'RESOLVED' ? (
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #f1f5f9', fontSize: 13.5, color: '#334155' }}>
                    <strong>{OUTCOMES.find((o) => o.value === d.outcome)?.label || d.outcome}</strong>
                    {' · '}{d.resolution}
                    <div style={{ color: '#64748b', fontSize: 12.5, marginTop: 4 }}>Resolved {when(d.resolvedAt)}</div>
                  </div>
                ) : (
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #f1f5f9' }}>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                      <select
                        value={draft[d.id]?.outcome || ''}
                        onChange={(e) => setDraft((x) => ({ ...x, [d.id]: { ...x[d.id], outcome: e.target.value } }))}
                        style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13.5 }}
                      >
                        <option value="">Choose an outcome…</option>
                        {OUTCOMES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                      <textarea
                        value={draft[d.id]?.resolution || ''}
                        onChange={(e) => setDraft((x) => ({ ...x, [d.id]: { ...x[d.id], resolution: e.target.value } }))}
                        placeholder="What was decided, and why"
                        rows={2}
                        style={{ flex: 1, minWidth: 260, padding: 8, borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13.5, fontFamily: 'inherit' }}
                      />
                      <button
                        type="button"
                        onClick={() => resolve(d.id)}
                        style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: '#059669', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                      >
                        Record resolution
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
