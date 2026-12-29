import React, { useState, useMemo } from 'react';
import { Search, Filter, Eye, FileText, ArrowRight, Shield } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import RFQDetailModal from './components/RFQDetailModal';
import { loadOffers } from '../../data/offers';
import styles from './admin.module.css';

const STATUS_FILTERS = ['All Statuses', 'Submitted', 'Under Review', 'Negotiating', 'Accepted', 'Rejected', 'Expired'];

export default function AdminRFQsPage() {
  const [rfqs, setRfqs] = useState(loadOffers);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Statuses');
  const [selectedRfq, setSelectedRfq] = useState(null);

  const filteredRfqs = useMemo(() => {
    return rfqs.filter(r => {
      const buyerText = (r.buyerName || r.buyerCompany || r.buyer?.name || 'Priya Sharma').toLowerCase();
      const sellerText = (r.sellerName || r.sellerCompany || r.seller?.name || 'Raj Mehta').toLowerCase();
      const productText = (r.productTitle || r.product?.title || '').toLowerCase();
      const rfqId = (r.id || '').toLowerCase();

      const matchSearch =
        buyerText.includes(search.toLowerCase()) ||
        sellerText.includes(search.toLowerCase()) ||
        productText.includes(search.toLowerCase()) ||
        rfqId.includes(search.toLowerCase());

      const matchStatus =
        statusFilter === 'All Statuses' ||
        (r.status || 'Negotiating').toLowerCase() === statusFilter.toLowerCase();

      return matchSearch && matchStatus;
    });
  }, [rfqs, search, statusFilter]);

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>RFQs &amp; Offers Monitoring</h1>
          <p className={styles.pageSubtitle}>
            Monitor bilateral price negotiations, counter-offers, and commercial quote lifecycles across the platform.
          </p>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.filterGroup}>
            <div className={styles.searchBox}>
              <Search size={15} color="#64748b" />
              <input
                type="text"
                placeholder="Search RFQ ID, buyer, seller, product..."
                className={styles.searchInput}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              className={styles.selectBox}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              aria-label="Filter by Status"
            >
              {STATUS_FILTERS.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <span style={{ fontSize: 13, color: '#64748b' }}>
            Showing <strong>{filteredRfqs.length}</strong> active &amp; historical negotiations
          </span>
        </div>

        {/* Table */}
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>RFQ Reference</th>
                <th>Buyer</th>
                <th>Seller</th>
                <th>Product</th>
                <th>Qty</th>
                <th>Requested Value</th>
                <th>Current Offer</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Audit</th>
              </tr>
            </thead>
            <tbody>
              {filteredRfqs.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    No RFQs match the selected search criteria.
                  </td>
                </tr>
              ) : (
                filteredRfqs.map(rfq => {
                  const targetPrice = rfq.targetPrice || rfq.offerPrice || 1200000;
                  const currentOffer = rfq.counterOfferPrice || rfq.currentOffer || targetPrice;
                  const status = rfq.status || 'Negotiating';

                  return (
                    <tr key={rfq.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#0f172a' }}>
                        {rfq.id}
                      </td>
                      <td>
                        <span style={{ fontWeight: 600, color: '#0f172a', display: 'block' }}>
                          {rfq.buyerName || rfq.buyer?.name || 'Priya Sharma'}
                        </span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>
                          {rfq.buyerCompany || rfq.buyer?.company || 'BuildRight Infra Ltd.'}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600, color: '#0f172a', display: 'block' }}>
                          {rfq.sellerName || rfq.seller?.name || 'Raj Mehta'}
                        </span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>
                          {rfq.sellerCompany || rfq.seller?.company || 'KSB India Pvt. Ltd.'}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 500, color: '#1e293b' }}>
                          {rfq.productTitle || rfq.product?.title || 'Industrial Surplus Lot'}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{rfq.quantity || 1}</td>
                      <td>
                        <span style={{ fontWeight: 600, color: '#0284c7' }}>
                          ₹{Number(targetPrice).toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 700, color: '#059669' }}>
                          ₹{Number(currentOffer).toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td>
                        <span className={`${styles.badge} ${
                          status === 'Accepted' ? styles.badgeSuccess :
                          status === 'Rejected' || status === 'Expired' ? styles.badgeDanger :
                          status === 'Negotiating' ? styles.badgeInfo : styles.badgeWarning
                        }`}>
                          {status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSm}`}
                          onClick={() => setSelectedRfq(rfq)}
                          title="Inspect complete negotiation trail"
                        >
                          <Eye size={12} /> Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.tableFooter}>
          <span>RFQ Monitor • Commercial Integrity Protection</span>
          <span style={{ color: '#64748b' }}>Admin Monitoring Mode: Bilateral negotiations remain commercial secret.</span>
        </div>
      </div>

      <RFQDetailModal
        rfq={selectedRfq}
        isOpen={!!selectedRfq}
        onClose={() => setSelectedRfq(null)}
      />
    </AdminLayout>
  );
}
