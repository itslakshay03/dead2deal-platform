import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package, Truck, FileText, Download, CheckCircle2,
  Clock, ShieldCheck, Search, ChevronRight, ExternalLink
} from 'lucide-react';
import DashboardLayout from '../SellerDashboard/DashboardLayout';
import { getOrdersForSeller, ORDER_STATUS } from '../../data/orders';
import { useAuth } from '../../context/AuthContext';
import styles from './Orders.module.css';

const formatINR = (n) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);

const formatDate = (isoStr) => {
  const d = new Date(isoStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function SellerOrdersView() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadMsg, setDownloadMsg] = useState('');

  const sellerOrders = getOrdersForSeller(user?.id || 'user_001');

  const filteredOrders = sellerOrders.filter((ord) => {
    const matchesTab =
      activeTab === 'All' ||
      (activeTab === 'In Transit' && ord.status === ORDER_STATUS.IN_TRANSIT) ||
      (activeTab === 'Completed' && (ord.status === ORDER_STATUS.COMPLETED || ord.status === ORDER_STATUS.DELIVERED));
    const matchesSearch =
      ord.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ord.buyer.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ord.items.some((i) => i.title.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  const handleDownloadChallan = (orderId) => {
    setDownloadMsg(`Delivery Challan & E-Way Bill for ${orderId} generated & downloaded.`);
    setTimeout(() => setDownloadMsg(''), 4000);
  };

  return (
    <DashboardLayout>
      <div className={styles.sellerWrapper}>
        <div className={styles.sellerHeader}>
          <div>
            <h1 className={styles.sellerTitle}>Customer Orders &amp; Fulfillment</h1>
            <p className={styles.sellerSub}>
              Manage confirmed deals, monitor carrier dispatches, and track bank escrow payout releases.
            </p>
          </div>
          <div className={styles.kpiPills}>
            <div className={styles.kpiPill}>
              <span className={styles.kpiLabel}>Total Sales Settled</span>
              <strong className={styles.kpiValue}>₹8,24,000</strong>
            </div>
            <div className={styles.kpiPill}>
              <span className={styles.kpiLabel}>In Escrow Pipeline</span>
              <strong className={styles.kpiValue}>₹22,57,500</strong>
            </div>
          </div>
        </div>

        {downloadMsg && (
          <div className={styles.alertSuccess}>
            <CheckCircle2 size={18} />
            <span>{downloadMsg}</span>
          </div>
        )}

        {/* Controls */}
        <div className={styles.controlsRow}>
          <div className={styles.tabs}>
            {['All', 'In Transit', 'Completed'].map((tab) => (
              <button
                key={tab}
                className={`${styles.tabBtn} ${activeTab === tab ? styles.tabBtnActive : ''}`}
                onClick={() => setActiveTab(tab)}
                type="button"
              >
                {tab}
              </button>
            ))}
          </div>

          <div className={styles.searchWrap}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search by Order ID, buyer, item..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
          </div>
        </div>

        {/* Orders Table / Cards */}
        {filteredOrders.length === 0 ? (
          <div className={styles.emptyCard}>
            <Package size={48} className={styles.emptyIcon} />
            <h3>No orders found</h3>
            <p>No orders match the selected filter criteria.</p>
          </div>
        ) : (
          <div className={styles.ordersList}>
            {filteredOrders.map((ord) => (
              <div key={ord.id} className={styles.orderCard}>
                <div className={styles.orderCardHead}>
                  <div className={styles.headLeft}>
                    <span className={styles.orderId}>{ord.id}</span>
                    <span className={styles.orderDate}>Received: {formatDate(ord.createdAt)}</span>
                  </div>
                  <div className={styles.headRight}>
                    <span className={styles.statusPillSeller}>
                      {ord.status}
                    </span>
                  </div>
                </div>

                <div className={styles.orderCardBody}>
                  <div className={styles.buyerBox}>
                    <span className={styles.buyerLabel}>Buyer Entity:</span>
                    <strong>{ord.buyer.company}</strong>
                    <span>GSTIN: {ord.buyer.gstin}</span>
                    <span>Consignee: {ord.buyer.shippingAddress.city}, {ord.buyer.shippingAddress.state}</span>
                  </div>

                  <div className={styles.itemsSection}>
                    {ord.items.map((item) => (
                      <div key={item.id} className={styles.itemRow}>
                        <img src={item.image} alt={item.title} className={styles.itemThumb} />
                        <div className={styles.itemMeta}>
                          <h4>{item.title}</h4>
                          <div className={styles.itemSpecs}>
                            <span>Declared Condition: <strong>{item.condition}</strong></span>
                            <span>Qty: <strong>{item.quantity} units</strong></span>
                            <span>HSN: {item.hsnCode}</span>
                          </div>
                        </div>
                        <div className={styles.itemPriceCol}>
                          <span className={styles.itemTotal}>₹{formatINR(item.totalPrice)}</span>
                          <span className={styles.itemUnit}>₹{formatINR(item.unitPrice)} / unit</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {ord.tracking && (
                    <div className={styles.trackingBox}>
                      <div className={styles.trackingMeta}>
                        <div>
                          <span className={styles.trackLabel}>Dispatch Carrier:</span>
                          <strong>{ord.tracking.carrier} ({ord.tracking.trackingNumber})</strong>
                        </div>
                        <div>
                          <span className={styles.trackLabel}>Current Location:</span>
                          <span>{ord.tracking.currentLocation}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className={styles.orderCardFoot}>
                  <div className={styles.escrowStatus}>
                    <ShieldCheck size={18} className={styles.escrowIcon} />
                    <div>
                      <strong>Payout Status: {ord.pricing.payoutStatus}</strong>
                      <p>Receivable Amount: <strong>₹{formatINR(ord.pricing.subtotal)}</strong> (Gross Deal: ₹{formatINR(ord.pricing.totalAmount)})</p>
                    </div>
                  </div>

                  <div className={styles.footActions}>
                    <button
                      type="button"
                      className={styles.invoiceBtn}
                      onClick={() => handleDownloadChallan(ord.id)}
                    >
                      <Download size={14} /> Dispatch Challan &amp; E-Way Bill
                    </button>
                    <Link to="/offers" className={styles.detailsBtn}>
                      View Deal Thread &rarr;
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
