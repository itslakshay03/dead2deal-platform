import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BarChart3 } from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';

/**
 * Per-deal recovery detail is not built. It needs the payout and dispute records from
 * Phase 4 and 5 (what was recovered, when, and how it was settled), so this page says that
 * rather than showing placeholder figures.
 */
export default function AnalyticsDetailPage() {
  return (
    <DashboardLayout>
      <div style={{ padding: '24px 28px', maxWidth: 720 }}>
        <Link to="/analytics" style={{ color: '#059669', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
          <ArrowLeft size={14} /> Back to analytics
        </Link>
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '40px 24px', textAlign: 'center' }}>
          <BarChart3 size={28} style={{ color: '#9ca3af' }} />
          <h2 style={{ margin: '10px 0 6px', color: '#0f172a' }}>Per-deal detail is not built yet</h2>
          <p style={{ color: '#6b7280', margin: 0, fontSize: 14 }}>
            This view needs payout and settlement records, which arrive with the payments work in Phase 4.
            Until then the analytics page shows only what can be counted today.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
