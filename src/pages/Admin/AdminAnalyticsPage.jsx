import React, { useEffect, useState } from 'react';
import AdminLayout from './layout/AdminLayout';
import { getAnalytics } from '../../services/adminService';
import { formatDate, formatTime, formatDateTime } from '../../utils/datetime';

/**
 * Platform analytics, computed from the rows that exist.
 *
 * Every figure on this page is a count or a sum the API takes from the database. When a figure
 * cannot be computed the page says so instead of showing a placeholder that looks real.
 */
const card = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '18px 20px' };

const inr = (n) => (n === null || n === undefined ? '—' : `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
const num = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('en-IN'));

function Stat({ label, value, sub }) {
  return (
    <div style={card}>
      <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.4 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', marginTop: 6 }}>{value}</div>
      {sub && <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function Breakdown({ title, data, note }) {
  const entries = Object.entries(data || {});
  return (
    <div style={card}>
      <h3 style={{ margin: '0 0 10px', fontSize: 15 }}>{title}</h3>
      {entries.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>{note || 'Nothing recorded yet.'}</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
          <tbody>
            {entries.map(([key, count]) => (
              <tr key={key}>
                <td style={{ padding: '6px 0', color: '#334155' }}>{String(key).replaceAll('_', ' ').toLowerCase()}</td>
                <td style={{ padding: '6px 0', textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>{num(count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [state, setState] = useState({ loading: true, data: null, error: '' });

  useEffect(() => {
    getAnalytics()
      .then((data) => setState({ loading: false, data, error: '' }))
      .catch((err) => setState({ loading: false, data: null, error: err?.message || 'Could not load analytics.' }));
  }, []);

  const { data, loading, error } = state;

  return (
    <AdminLayout>
      <div style={{ padding: '24px 28px', maxWidth: 1080 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>Platform analytics</h1>
        <p style={{ margin: '6px 0 18px', color: '#475569', fontSize: 14 }}>
          Counted from the platform's own records. A dash means the figure could not be computed, not that it is zero.
        </p>

        {loading && <div style={card}>Loading analytics…</div>}
        {error && <div style={{ ...card, color: '#b91c1c' }}>{error}</div>}

        {data && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
              {/* A status with no rows is absent from the grouped count, which is a zero, not an
                  unknown: the page used to print "— drafts, — sold" for statuses that simply had
                  nothing in them. */}
              <Stat label="Active listings" value={num(data.listings?.byStatus?.ACTIVE ?? 0)} sub={`${num(data.listings?.byStatus?.DRAFT ?? 0)} drafts, ${num(data.listings?.byStatus?.SOLD ?? 0)} sold`} />
              {/* The headline counts every order the book holds, so it adds up to the breakdown
                  below it. The value beside it is the money on the orders that were not cancelled,
                  and it says which rows it leaves out. */}
              <Stat
                label="Orders"
                value={num(data.orders?.count)}
                sub={`${num(data.orders?.byStatus?.COMPLETED ?? 0)} completed, ${num(data.orders?.byStatus?.IN_TRANSIT ?? 0)} in transit, ${num(data.orders?.byStatus?.CANCELLED ?? 0)} cancelled`}
              />
              <Stat
                label="Order value"
                value={inr(data.orders?.placedValue ?? data.orders?.totalValue)}
                sub={
                  data.orders?.cancelledCount
                    ? `Orders placed, excluding ${num(data.orders.cancelledCount)} cancelled (${inr(data.orders?.totalValue)} with them)`
                    : 'Sum of every order placed'
                }
              />
              <Stat label="Funds released" value={inr(data.payments?.releasedValue)} sub="Payments marked RELEASED" />
              {/* One definition of "accounts": everyone, with the split underneath. The dashboard
                  counted the admin and this page did not, so the two screens disagreed by one. */}
              <Stat
                label="Accounts"
                value={num(Object.values(data.users?.byRole || {}).reduce((sum, n) => sum + Number(n || 0), 0))}
                sub={`${num(data.users?.byRole?.BUYER ?? 0)} buyers, ${num(data.users?.byRole?.SELLER ?? 0)} sellers, ${num(data.users?.byRole?.ADMIN ?? 0)} admin`}
              />
              <Stat label="Seller rating" value={data.reviews?.average ? `${data.reviews.average} / 5` : 'No reviews yet'} sub={`${num(data.reviews?.count)} reviews recorded`} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14, marginTop: 14 }}>
              <Breakdown title="Orders by status" data={data.orders?.byStatus} />
              <Breakdown title="Payments by status" data={data.payments?.byStatus} />
              <Breakdown title="Disputes by status" data={data.disputes?.byStatus} note="No dispute has been raised." />
              <div style={card}>
                <h3 style={{ margin: '0 0 10px', fontSize: 15 }}>Top categories by live listings</h3>
                {(data.listings?.topCategories || []).length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13.5, color: '#64748b' }}>No live listings.</p>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
                    <tbody>
                      {data.listings.topCategories.map((row) => (
                        <tr key={row.category}>
                          <td style={{ padding: '6px 0', color: '#334155' }}>{row.category}</td>
                          <td style={{ padding: '6px 0', textAlign: 'right', fontWeight: 700 }}>{num(row.count)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <p style={{ marginTop: 16, fontSize: 12.5, color: '#94a3b8' }}>
              Generated {formatDateTime(data.generatedAt)}. RFQs {num(data.rfqs)}, offers {num(data.offers)}.
            </p>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
