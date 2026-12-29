import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BarChart3 } from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import { getSellerDashboard } from '../../services/sellerDashboardService';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const compact = (n) => {
  const value = Number(n || 0);
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  return inr(value);
};

const card = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '18px 20px' };
const th = { textAlign: 'left', fontSize: 12, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.4, paddingBottom: 8 };
const td = { padding: '10px 0', borderTop: '1px solid #f3f4f6', fontSize: 14, color: '#111827' };

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    getSellerDashboard()
      .then((res) => { if (mounted) setData(res); })
      .catch((err) => { if (mounted) setError(err.message || 'Analytics could not be loaded.'); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const hasActivity = data && (data.enquiryStats.enquiries > 0 || data.orderStats.total > 0);

  return (
    <DashboardLayout>
      <div style={{ padding: '24px 28px', maxWidth: 1100 }}>
        <Link to="/dashboard" style={{ color: '#059669', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
          <ArrowLeft size={14} /> Back to dashboard
        </Link>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>Analytics</h1>
        <p style={{ color: '#6b7280', margin: '4px 0 20px', fontSize: 14 }}>
          Your own enquiries, orders and revenue. Everything here is counted from your listings.
        </p>

        {error && (
          <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: 10, padding: '12px 16px', marginBottom: 16 }}>
            {error}
          </div>
        )}

        {loading && <p style={{ color: '#6b7280' }}>Loading…</p>}

        {data && !hasActivity && (
          <div style={{ ...card, textAlign: 'center', padding: '40px 20px' }}>
            <BarChart3 size={28} style={{ color: '#9ca3af' }} />
            <h3 style={{ margin: '10px 0 4px', color: '#0f172a' }}>No activity to chart yet</h3>
            <p style={{ color: '#6b7280', margin: 0, fontSize: 14 }}>
              Charts appear once your listings start receiving enquiries and orders. Nothing is estimated in the meantime.
            </p>
          </div>
        )}

        {data && hasActivity && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 18 }}>
              <div style={card}>
                <p style={{ margin: 0, fontSize: 12, color: '#6b7280', fontWeight: 700 }}>ENQUIRIES</p>
                <p style={{ margin: '6px 0 0', fontSize: 24, fontWeight: 800 }}>{data.enquiryStats.enquiries}</p>
                <p style={{ margin: 0, fontSize: 12, color: '#9ca3af' }}>{data.enquiryStats.enquiriesLast30Days} in the last 30 days</p>
              </div>
              <div style={card}>
                <p style={{ margin: 0, fontSize: 12, color: '#6b7280', fontWeight: 700 }}>ORDERS</p>
                <p style={{ margin: '6px 0 0', fontSize: 24, fontWeight: 800 }}>{data.orderStats.total}</p>
                <p style={{ margin: 0, fontSize: 12, color: '#9ca3af' }}>{data.orderStats.unitsSold} units sold</p>
              </div>
              <div style={card}>
                <p style={{ margin: 0, fontSize: 12, color: '#6b7280', fontWeight: 700 }}>BOOKED REVENUE</p>
                <p style={{ margin: '6px 0 0', fontSize: 24, fontWeight: 800 }}>{compact(data.orderStats.revenue)}</p>
                <p style={{ margin: 0, fontSize: 12, color: '#9ca3af' }}>Excludes cancelled orders</p>
              </div>
              <div style={card}>
                <p style={{ margin: 0, fontSize: 12, color: '#6b7280', fontWeight: 700 }}>LISTED VALUE</p>
                <p style={{ margin: '6px 0 0', fontSize: 24, fontWeight: 800 }}>{compact(data.listingStats.listedValue)}</p>
                <p style={{ margin: 0, fontSize: 12, color: '#9ca3af' }}>{data.listingStats.unitsAvailable} units live</p>
              </div>
            </div>

            <div style={{ ...card, marginBottom: 18 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 12px' }}>Last six months</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10, alignItems: 'end', height: 160 }}>
                {data.monthly.map((month) => {
                  const peak = Math.max(...data.monthly.map((m) => m.revenue), 1);
                  return (
                    <div key={month.month} style={{ textAlign: 'center' }}>
                      <div
                        title={`${month.month}: ${compact(month.revenue)} · ${month.enquiries} enquiries · ${month.orders} orders`}
                        style={{
                          height: Math.max(4, (month.revenue / peak) * 110),
                          background: month.revenue > 0 ? '#059669' : '#e5e7eb',
                          borderRadius: 6,
                          marginBottom: 6,
                        }}
                      />
                      <p style={{ margin: 0, fontSize: 12, color: '#6b7280' }}>{month.month}</p>
                      <p style={{ margin: 0, fontSize: 11, color: '#9ca3af' }}>{month.orders} ord</p>
                    </div>
                  );
                })}
              </div>
              <p style={{ margin: '10px 0 0', fontSize: 12, color: '#9ca3af' }}>Bar height is booked revenue per month.</p>
            </div>

            <div style={card}>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 12px' }}>By category</h2>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={th}>Category</th>
                    <th style={th}>Listings</th>
                    <th style={th}>Units live</th>
                    <th style={th}>Listed value</th>
                    <th style={th}>Enquiries</th>
                    <th style={th}>Orders</th>
                    <th style={th}>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byCategory.map((row) => (
                    <tr key={row.category}>
                      <td style={{ ...td, fontWeight: 600 }}>{row.category}</td>
                      <td style={td}>{row.listings}</td>
                      <td style={td}>{row.unitsAvailable}</td>
                      <td style={td}>{compact(row.listedValue)}</td>
                      <td style={td}>{row.enquiries}</td>
                      <td style={td}>{row.orders}</td>
                      <td style={td}>{compact(row.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
