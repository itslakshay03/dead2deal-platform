import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';

/**
 * Platform analytics are not built yet, and this page says so.
 *
 * The prototype rendered a KPI grid, a revenue trend and category splits from a mock module -
 * numbers that looked authoritative and were invented. There is no analytics endpoint in the
 * API. Until there is, the honest thing is to send the operator to the figures that are real.
 */
export default function AdminAnalyticsPage() {
  return (
    <AdminLayout>
      <div style={{ padding: '24px 28px', maxWidth: 900 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>Platform analytics</h1>
        <div style={{
          marginTop: 18, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 14,
          padding: '22px 24px', display: 'flex', gap: 14, alignItems: 'flex-start',
        }}>
          <AlertTriangle size={20} style={{ color: '#b45309', flexShrink: 0, marginTop: 2 }} />
          <div>
            <p style={{ margin: 0, fontWeight: 700, color: '#92400e', fontSize: 15 }}>
              Analytics are not part of the platform yet
            </p>
            <p style={{ margin: '6px 0 0', color: '#92400e', fontSize: 14, lineHeight: 1.5 }}>
              There is no analytics endpoint, so there is no revenue trend, category split or
              conversion series to show. The page this replaced drew all of those from invented
              sample data, which is worse than showing nothing. The figures that do exist are the
              live counts on the{' '}
              <Link to="/admin/dashboard" style={{ color: '#92400e', fontWeight: 700 }}>Platform Overview</Link>.
            </p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
