import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package, IndianRupee, MessageSquare, ShoppingCart, Plus, ArrowRight, AlertTriangle, Activity,
} from 'lucide-react';
import DashboardLayout from './DashboardLayout';
import { getSellerDashboard } from '../../services/sellerDashboardService';
import { formatDate, formatTime, formatDateTime } from '../../utils/datetime';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const compact = (n) => {
  const value = Number(n || 0);
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  return inr(value);
};

const card = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '18px 20px' };
const kpiValue = { fontSize: 26, fontWeight: 800, color: '#0f172a', margin: '6px 0 2px' };
const kpiLabel = { fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.4 };
const kpiSub = { fontSize: 12, color: '#9ca3af', margin: 0 };
const sectionTitle = { fontSize: 16, fontWeight: 700, color: '#0f172a', margin: '0 0 12px' };

function Kpi({ icon: Icon, label, value, sub, tone = '#059669' }) {
  return (
    <div style={card}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: tone }}>
        <Icon size={16} />
        <span style={kpiLabel}>{label}</span>
      </div>
      <p style={kpiValue}>{value}</p>
      <p style={kpiSub}>{sub}</p>
    </div>
  );
}

export default function SellerDashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    getSellerDashboard()
      .then((res) => { if (mounted) setData(res); })
      .catch((err) => { if (mounted) setError(err.message || 'Your dashboard could not be loaded.'); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  return (
    <DashboardLayout>
      <div style={{ padding: '24px 28px', maxWidth: 1200 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>Dashboard</h1>
            <p style={{ color: '#6b7280', margin: '4px 0 0', fontSize: 14 }}>
              Your own listings, enquiries and orders, counted from the database.
            </p>
          </div>
          <Link
            to="/inventory/new"
            style={{ background: '#047857', color: '#fff', borderRadius: 10, padding: '10px 16px', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            <Plus size={16} /> Add inventory
          </Link>
        </div>

        {error && (
          <div role="alert" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: 10, padding: '12px 16px', marginBottom: 16 }}>
            {error}
          </div>
        )}

        {loading && <p style={{ color: '#6b7280' }}>Loading your numbers…</p>}

        {data && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 20 }}>
              <Kpi
                icon={Package}
                label="Live listings"
                value={data.listingStats.active}
                sub={`${data.listingStats.unitsAvailable.toLocaleString('en-IN')} units · ${data.listingStats.draft} draft`}
              />
              <Kpi
                icon={IndianRupee}
                label="Listed value"
                value={compact(data.listingStats.listedValue)}
                sub="Asking price × quantity, live listings"
                tone="#0284c7"
              />
              <Kpi
                icon={MessageSquare}
                label="Enquiries"
                value={data.enquiryStats.enquiries}
                sub={`${data.enquiryStats.enquiriesLast30Days} in the last 30 days`}
                tone="#d97706"
              />
              <Kpi
                icon={ShoppingCart}
                label="Orders"
                value={data.orderStats.total}
                sub={`${data.orderStats.active} active · ${compact(data.orderStats.revenue)} booked`}
                tone="#7c3aed"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)', gap: 16 }}>
              <div style={card}>
                <h2 style={sectionTitle}>Needs attention</h2>
                {data.needsAttention.length === 0 ? (
                  <p style={{ color: '#6b7280', fontSize: 14, margin: 0 }}>
                    Nothing is sitting idle. Every live listing is recent or has enquiries.
                  </p>
                ) : (
                  <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
                    {data.needsAttention.map((listing) => (
                      <li key={listing.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                        <AlertTriangle size={16} style={{ color: '#d97706', marginTop: 2, flexShrink: 0 }} />
                        <div>
                          <Link to={`/inventory/edit/${listing.id}`} style={{ color: '#0f172a', fontWeight: 600, textDecoration: 'none' }}>
                            {listing.title}
                          </Link>
                          <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>
                            {listing.reasons.join(' · ')} · {inr(listing.askingPrice)} each, {listing.quantity} available
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div style={card}>
                <h2 style={sectionTitle}>Recent activity</h2>
                {data.recentActivity.length === 0 ? (
                  <p style={{ color: '#6b7280', fontSize: 14, margin: 0 }}>
                    No enquiries or orders yet. Once a buyer enquires, it shows up here.
                  </p>
                ) : (
                  <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 12 }}>
                    {data.recentActivity.map((event) => (
                      <li key={`${event.type}-${event.at}-${event.title}`} style={{ display: 'flex', gap: 10 }}>
                        <Activity size={15} style={{ color: '#059669', marginTop: 2, flexShrink: 0 }} />
                        <div>
                          <p style={{ margin: 0, fontSize: 14, color: '#0f172a', fontWeight: 600 }}>{event.title}</p>
                          <p style={{ margin: '2px 0 0', fontSize: 12, color: '#6b7280' }}>
                            {event.detail} · {formatDate(event.at)} · {event.status}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div style={{ ...card, marginTop: 16 }}>
              <h2 style={sectionTitle}>Where to go next</h2>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/buyer-matching" style={{ color: '#059669', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  See which buyers match your listings <ArrowRight size={14} />
                </Link>
                <Link to="/inventory" style={{ color: '#059669', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  Manage inventory <ArrowRight size={14} />
                </Link>
                <Link to="/orders" style={{ color: '#059669', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  View orders <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
