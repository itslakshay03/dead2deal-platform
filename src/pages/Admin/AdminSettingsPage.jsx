import { CardsSkeleton } from './AdminSkeleton';
import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import { getPlatformSettings, saveGoodsGstRates } from '../../services/adminService';

/**
 * Platform settings are not stored anywhere yet.
 *
 * The prototype let an operator toggle "platform fee", "escrow auto-release" and similar
 * switches and saved them to localStorage, which changed nothing. The values the platform
 * genuinely needs are commercial terms only the client can supply, so this page lists what is
 * missing instead of offering switches that do nothing.
 */
/**
 * What the platform still needs from the client, derived from the values actually in force.
 *
 * A fixed list used to sit under the live values and contradict them: the page showed a
 * commission of 5% and, three lines lower, said the commission was still waiting on the client.
 */
function neededFrom(data) {
  const policy = data?.policy || {};
  const payments = data?.payments || {};
  const rates = data?.goodsGstRates || {};
  const rows = [];
  if (!policy.payoutHoldDays) rows.push({ item: 'Payout timing', why: 'When seller funds release after delivery is confirmed.' });
  if (!policy.gstin) rows.push({ item: 'Platform GSTIN', why: 'Needed on invoices before any order can be billed as a tax invoice.' });
  // A placeholder rate is not the client's rate. The fields are filled so the demo can run, but
  // the numbers the client has to supply are still outstanding, so this stays on the list.
  if (!Object.keys(rates).length || data?.goodsGstRatesSource !== 'client') {
    rows.push({ item: 'GST rate on goods, per category', why: 'Without it an order cannot compute goods GST and the invoice stays a proforma. Enter it below once the client confirms the rate for each category.' });
  }
  if (!payments.gatewayConfigured) rows.push({ item: 'Payment gateway keys', why: 'Collection and payouts both depend on them.' });
  return rows;
}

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

// Where the stored rates came from. 'client' is the only value that means the client supplied
// them. The platform seeds 'placeholder' so the demo can run, and a record with no source at all
// has never been confirmed by anybody, so it is treated the same way.
function rateSource(data) {
  return data?.goodsGstRatesSource === 'client' ? 'client' : 'placeholder';
}

// A category is 'unset' when no rate is stored, 'placeholder' when a rate is stored that the
// client has not supplied, 'zero' when the client deliberately set 0, and 'set' otherwise.
//
// The admin desk shows the four states differently. A seeded 18% used to read exactly like a
// confirmed 18%, which is the one thing this screen must never do: an operator, or the client
// looking over their shoulder, cannot tell a demo default from a rate somebody agreed to.
function rateState(category, rates, source) {
  const raw = rates ? rates[category] : undefined;
  if (raw === undefined || raw === null || String(raw).trim() === '') return 'unset';
  if (source !== 'client') return 'placeholder';
  return Number(raw) === 0 ? 'zero' : 'set';
}

const RATE_CHIP = {
  unset: { label: 'Not set', style: { background: '#fffbeb', color: '#b45309' } },
  placeholder: { label: 'Placeholder', style: { background: '#fff7ed', color: '#c2410c' } },
  zero: { label: '0% — no GST', style: { background: '#fef2f2', color: '#b91c1c' } },
  set: { label: 'Set', style: { background: '#ecfdf5', color: '#047857' } },
};

export default function AdminSettingsPage() {
  const [state, setState] = useState({ loading: true, data: null, error: '' });
  const [rates, setRates] = useState({});
  const [rateSaving, setRateSaving] = useState(false);
  const [rateMessage, setRateMessage] = useState('');

  useEffect(() => {
    getPlatformSettings()
      .then((data) => {
        setState({ loading: false, data, error: '' });
        setRates(data?.goodsGstRates || {});
      })
      .catch((err) => setState({ loading: false, data: null, error: err?.message || 'Could not load settings.' }));
  }, []);


  const [confirmZeroAll, setConfirmZeroAll] = useState(false);

  const saveRates = async () => {
    const values = Object.values(rates).map(Number).filter((n) => Number.isFinite(n));
    const allZero = values.length > 0 && values.every((n) => n === 0);
    const storedHasRates = Object.values(state.data?.goodsGstRates || {}).some((n) => Number(n) > 0);
    if (allZero && storedHasRates && !confirmZeroAll) {
      setConfirmZeroAll(true);
      setRateMessage('Every category is 0% in this form. That bills goods with no GST on every new order — press Save rates again only if that is what the client wants.');
      return;
    }
    setRateSaving(true);
    setRateMessage('');
    try {
      const saved = await saveGoodsGstRates(rates, confirmZeroAll);
      setRates(saved.goodsGstRates || rates);
      setConfirmZeroAll(false);
      setRateMessage('Saved. New orders will compute goods GST at these rates; orders already placed keep the numbers they were priced with.');
      setState((s) => (s.data ? { ...s, data: { ...s.data, goodsGstRates: saved.goodsGstRates || {} } } : s));
    } catch (err) {
      setRateMessage(err?.message || 'The rates could not be saved.');
    } finally {
      setRateSaving(false);
    }
  };

  const { data, loading, error } = state;
  // One source for the whole card. Per-category state follows it, so the note and every chip
  // say the same thing.
  const gstSource = rateSource(data);
  const storedRates = data?.goodsGstRates || {};
  const storedValues = (data?.categories || [])
    .map((c) => storedRates[c])
    .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(Number);
  // What the placeholders actually are, read from the record rather than assumed: the demo seed
  // sets one rate on every category, but a partly-filled placeholder must not be described as
  // "18% on every category".
  const uniformPlaceholder = storedValues.length > 0 && storedValues.every((v) => v === storedValues[0])
    ? storedValues[0]
    : null;
  const placeholderShape = uniformPlaceholder !== null
    ? `${uniformPlaceholder}% on every category`
    : 'a starting rate on each category';

  return (
    <AdminLayout>
      <div style={{ padding: '24px 28px', maxWidth: 900 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>Platform settings</h1>
        {loading && <CardsSkeleton cards={3} />}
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
              {data.policy?.commissionPercent && (
                <p style={{ margin: '4px 0 10px', fontSize: 13, color: '#92400e', background: '#fffbeb', borderRadius: 10, padding: '10px 12px' }}>
                  Working figure, not a confirmed rate: {data.policy.commissionPercent}% is set in the
                  deployment configuration so the platform can price orders. The client has not confirmed
                  a commission in writing, and this figure is charged on every order until they do.
                </p>
              )}
              <ValueRow label="Payout hold (days)" value={data.policy?.payoutHoldDays} missing={!data.policy?.payoutHoldDays} />
              <ValueRow label="Platform GSTIN" value={data.policy?.gstin} missing={!data.policy?.gstin} />
              <ValueRow label="Platform legal name" value={data.policy?.legalName} missing={!data.policy?.legalName} />
              <ValueRow
                label="GST rate on the platform fee"
                value={data.policy?.gstRatePercent ? `${data.policy.gstRatePercent}%` : null}
                missing={!data.policy?.gstRatePercent || data.policy?.gstRatePercentSource !== 'config'}
              />
              {data.policy?.gstRatePercent && (
                <p style={{ margin: '4px 0 10px', fontSize: 13, color: '#475569' }}>
                  {data.policy?.gstRatePercentSource === 'config'
                    ? 'Set in the deployment configuration, not entered by the client.'
                    : 'The platform\u2019s own default for the GST on its service fee, set in the deployment configuration. The client has not supplied this figure.'}
                </p>
              )}
              {(data.policy?.missingPolicy || []).length > 0 && (
                <p style={{ margin: '12px 0 0', fontSize: 13.5, color: '#92400e', background: '#fffbeb', borderRadius: 10, padding: '10px 12px' }}>
                  These values can only come from the client. Until they are supplied, payouts are not calculated at all rather than estimated.
                </p>
              )}
            </div>

            <div style={{ ...card, marginTop: 14 }}>
              <h2 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 6px' }}>GST rate on the goods, by category</h2>
              <p style={{ margin: '0 0 12px', fontSize: 13, color: '#475569' }}>
                {gstSource === 'client'
                  ? 'These rates are recorded as the client\u2019s own.'
                  : 'These rates are not the client\u2019s.'} An order in a category with no rate cannot
                work out the GST on the goods, so it stays a proforma invoice. Changes apply to orders
                placed after saving.
              </p>
              {gstSource !== 'client' && (
                <p style={{ margin: '0 0 12px', fontSize: 13, color: '#92400e', background: '#fffbeb', borderRadius: 10, padding: '10px 12px' }}>
                  These are placeholder rates: {placeholderShape}, set so the demo can run end to end.
                  They are not the client&rsquo;s confirmed rates. Before go-live the client has to confirm the
                  real rate for each category, and saving it here replaces the placeholder.
                </p>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
                {(data.categories || []).map((category) => (
                  <label key={category} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: 13.5, color: '#334155' }}>
                    <span>{category}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <input
                        type="number"
                        min="0"
                        max="28"
                        step="0.01"
                        value={rates[category] ?? ''}
                        onChange={(e) => setRates((r) => ({ ...r, [category]: e.target.value }))}
                        aria-label={`GST rate on the goods for ${category}`}
                        aria-describedby={`gst-rate-state-${category.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`}
                        name={`gst-rate-${category.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`}
                        id={`gst-rate-${category.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`}
                        placeholder="not set"
                        style={{
                          width: 84, padding: '6px 8px', borderRadius: 8, fontSize: 13.5,
                          border: `1px solid ${rateState(category, rates, gstSource) === 'unset'
                            ? '#f59e0b'
                            : rateState(category, rates, gstSource) === 'placeholder' ? '#fdba74' : '#d1d5db'}`,
                        }}
                      />
                      <span style={{ color: '#64748b' }}>%</span>
                      {/* An empty field used to look like a 0% rate. The chip says which of the
                          three states this category is actually in. */}
                      <span
                        id={`gst-rate-state-${category.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`}
                        style={{ fontSize: 11.5, fontWeight: 600, borderRadius: 999, padding: '2px 8px', whiteSpace: 'nowrap', flexShrink: 0, ...RATE_CHIP[rateState(category, rates, gstSource)].style }}
                      >
                        {RATE_CHIP[rateState(category, rates, gstSource)].label}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              <p style={{ margin: '10px 0 0', fontSize: 12.5, color: '#475569' }}>
                A category marked <strong>Not set</strong> has no rate stored, so an order in it cannot
                work out the GST on the goods and stays a proforma invoice. <strong>Placeholder</strong>{' '}
                is a rate the platform put there so the demo could run; the client has not confirmed it,
                and the number shown is not theirs until they do. <strong>0% — no GST</strong>{' '}is a rate
                the client has deliberately set to zero. Saving with a field left blank keeps that
                category unset.
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 14 }}>
                <button
                  type="button"
                  onClick={saveRates}
                  disabled={rateSaving}
                  style={{ padding: '9px 16px', borderRadius: 8, border: 'none', background: rateSaving ? '#94a3b8' : '#047857', color: '#fff', fontWeight: 700, cursor: rateSaving ? 'default' : 'pointer' }}
                >
                  {rateSaving ? 'Saving…' : confirmZeroAll ? 'Save 0% on every category' : 'Save rates'}
                </button>
                {rateMessage && <span style={{ fontSize: 13, color: rateMessage.startsWith('Saved') ? '#047857' : '#b91c1c' }}>{rateMessage}</span>}
              </div>
            </div>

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
              {neededFrom(data).map((row) => (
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
