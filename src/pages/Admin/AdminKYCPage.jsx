import React, { useState, useMemo } from 'react';
import { ShieldCheck, Search, Filter, Eye, CheckCircle, XCircle, FileText, AlertCircle } from 'lucide-react';
import AdminLayout from './layout/AdminLayout';
import KYCReviewModal from './components/KYCReviewModal';
import { getAdminKYC, updateKYCStatus } from '../../data/adminData';
import styles from './admin.module.css';

const TABS = ['All', 'Pending Verification', 'Under Review', 'Verified', 'Rejected'];

export default function AdminKYCPage() {
  const [kycList, setKycList] = useState(getAdminKYC);
  const [activeTab, setActiveTab] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedKyc, setSelectedKyc] = useState(null);

  const filteredKYC = useMemo(() => {
    return kycList.filter(item => {
      const matchSearch =
        item.companyName.toLowerCase().includes(search.toLowerCase()) ||
        item.userName.toLowerCase().includes(search.toLowerCase()) ||
        item.gstin.toLowerCase().includes(search.toLowerCase()) ||
        item.pan.toLowerCase().includes(search.toLowerCase());

      const matchTab = activeTab === 'All' || item.status === activeTab;

      return matchSearch && matchTab;
    });
  }, [kycList, activeTab, search]);

  const handleApprove = (id, notes) => {
    const updated = updateKYCStatus(id, 'Verified', notes || 'Approved by Admin Compliance Desk');
    setKycList(updated);
    setSelectedKyc(null);
  };

  const handleReject = (id, notes) => {
    const updated = updateKYCStatus(id, 'Rejected', notes || 'Compliance documentation discrepancies');
    setKycList(updated);
    setSelectedKyc(null);
  };

  return (
    <AdminLayout>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderLeft}>
          <h1 className={styles.pageTitle}>KYC &amp; Entity Verification</h1>
          <p className={styles.pageSubtitle}>
            Verify corporate GSTIN, PAN, Board Resolutions, and bank documents for platform trading clearance.
          </p>
        </div>
      </div>

      <div className={styles.card}>
        {/* Status Tabs and Search */}
        <div className={styles.cardHeader}>
          <div className={styles.tabGroup}>
            {TABS.map(tab => (
              <button
                key={tab}
                type="button"
                className={`${styles.tabBtn} ${activeTab === tab ? styles.tabBtnActive : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className={styles.searchBox}>
            <Search size={15} color="#64748b" />
            <input
              type="text"
              placeholder="Search company, GSTIN, PAN..."
              className={styles.searchInput}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* KYC Table */}
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Company / Entity</th>
                <th>Contact Person</th>
                <th>Business Type</th>
                <th>GSTIN</th>
                <th>PAN</th>
                <th>Submitted</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredKYC.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    No KYC submissions match the selected criteria.
                  </td>
                </tr>
              ) : (
                filteredKYC.map(k => (
                  <tr key={k.id}>
                    <td>
                      <span style={{ fontWeight: 600, color: '#0f172a', display: 'block' }}>{k.companyName}</span>
                      <span style={{ fontSize: 11, color: '#64748b' }}>App ID: {k.id}</span>
                    </td>
                    <td>
                      <span style={{ fontWeight: 500 }}>{k.userName}</span>
                      <span style={{ fontSize: 11, color: '#64748b', display: 'block' }}>{k.email}</span>
                    </td>
                    <td>{k.businessType}</td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#0f172a' }}>{k.gstin}</td>
                    <td style={{ fontFamily: 'monospace', color: '#475569' }}>{k.pan}</td>
                    <td style={{ fontSize: 12, color: '#64748b' }}>
                      {new Date(k.submittedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td>
                      <span className={`${styles.badge} ${
                        k.status === 'Verified' ? styles.badgeSuccess :
                        k.status === 'Rejected' ? styles.badgeDanger :
                        k.status === 'Under Review' ? styles.badgeWarning : styles.badgeInfo
                      }`}>
                        {k.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSm}`}
                        onClick={() => setSelectedKyc(k)}
                      >
                        <Eye size={12} /> Review Application
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.tableFooter}>
          <span>KYC Compliance Desk • Real-time state persistence</span>
          <span style={{ color: '#64748b' }}>Prototype verification actions; no real GSTIN/PAN queries sent.</span>
        </div>
      </div>

      {/* Review Modal */}
      <KYCReviewModal
        kyc={selectedKyc}
        isOpen={!!selectedKyc}
        onClose={() => setSelectedKyc(null)}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </AdminLayout>
  );
}
