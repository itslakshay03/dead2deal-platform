import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin, Mail, Phone, ShieldCheck,
  CheckCircle2, ChevronRight, Save,
  LogOut, Bell
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import { useAuth } from '../../context/AuthContext';
import styles from './Profile.module.css';

export default function BuyerProfileView() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [companyInfo, setCompanyInfo] = useState({
    name: user?.name || 'Priya Sharma',
    email: user?.email || 'priya@buildright.in',
    phone: user?.phone || '+91 87654 32109',
    company: user?.company || 'BuildRight Infra Ltd.',
    category: user?.category || 'Construction & Infrastructure',
    gstin: '27AAACB2234M1Z2',
    pan: 'AAACB2234M',
  });

  const [preferences, setPreferences] = useState({
    emailRfqs: true,
    smsDispatch: true,
    categoryAlerts: true,
    weeklyDigest: false,
  });

  const [addresses, setAddresses] = useState([
    {
      id: 'addr_1',
      title: 'Main Factory Yard (Primary Consignee)',
      line1: 'Plot 45, MIDC Industrial Area, Phase II',
      city: 'Navi Mumbai',
      state: 'Maharashtra',
      pincode: '400705',
      contactPerson: 'Priya Sharma',
      contactPhone: '+91 87654 32109',
      isDefault: true,
    },
    {
      id: 'addr_2',
      title: 'Thane Central Warehouse',
      line1: 'Yard 12, Logistics Park, Bhiwandi',
      city: 'Thane',
      state: 'Maharashtra',
      pincode: '421302',
      contactPerson: 'Suresh Patil (Stores)',
      contactPhone: '+91 98231 44556',
      isDefault: false,
    },
  ]);

  const [isSaved, setIsSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3500);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className={styles.page}>
      <PublicNavbar />

      <main className={styles.main}>
        <div className={styles.container}>

          {/* Breadcrumbs */}
          <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <span className={styles.breadcrumbCurrent}>Buyer Corporate Profile</span>
          </nav>

          <div className={styles.profileHeader}>
            <div className={styles.avatarWrap} style={{ background: user?.avatarColor || '#0284c7' }}>
              {user?.initials || 'PS'}
            </div>
            <div className={styles.profileHeadInfo}>
              <div className={styles.nameRow}>
                <h1 className={styles.profileName}>{companyInfo.name}</h1>
                <span className={styles.verifiedBadge}>
                  <ShieldCheck size={14} /> Verified Buyer
                </span>
              </div>
              <p className={styles.profileCompany}>{companyInfo.company}</p>
              <div className={styles.quickContacts}>
                <span><Mail size={13} /> {companyInfo.email}</span>
                <span><Phone size={13} /> {companyInfo.phone}</span>
                <span><MapPin size={13} /> Mumbai, Maharashtra</span>
              </div>
            </div>

            {/* Logout Action */}
            <div style={{ marginLeft: 'auto', alignSelf: 'center' }}>
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  color: '#dc2626',
                  borderRadius: '8px',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
                id="buyer-logout-btn"
              >
                <LogOut size={15} /> Log Out
              </button>
            </div>
          </div>

          {isSaved && (
            <div className={styles.alertSuccess}>
              <CheckCircle2 size={18} />
              <span>Company profile and procurement details updated successfully.</span>
            </div>
          )}

          <div className={styles.profileLayout}>

            {/* Left: Company & Contact Form */}
            <div className={styles.formCol}>
              <form onSubmit={handleSave} className={styles.card}>
                <h3 className={styles.cardTitle}>Personal &amp; Company Information</h3>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Authorized Representative Name</label>
                    <input aria-label="Authorized Representative Name"
                      type="text"
                      value={companyInfo.name}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, name: e.target.value })}
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Enterprise Entity Name</label>
                    <input aria-label="Enterprise Entity Name"
                      type="text"
                      value={companyInfo.company}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, company: e.target.value })}
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Work Email (for Invoices &amp; RFQs)</label>
                    <input aria-label="Work Email (for Invoices &amp; RFQs)"
                      type="email"
                      value={companyInfo.email}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, email: e.target.value })}
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Mobile Number (for Dispatch OTP)</label>
                    <input aria-label="Mobile Number (for Dispatch OTP)"
                      type="tel"
                      value={companyInfo.phone}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, phone: e.target.value })}
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Corporate GSTIN</label>
                    <input aria-label="Corporate GSTIN"
                      type="text"
                      value={companyInfo.gstin}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, gstin: e.target.value })}
                      className={styles.input}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Permanent Account Number (PAN)</label>
                    <input aria-label="Permanent Account Number (PAN)"
                      type="text"
                      value={companyInfo.pan}
                      onChange={(e) => setCompanyInfo({ ...companyInfo, pan: e.target.value })}
                      className={styles.input}
                    />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label>Primary Procurement Industry</label>
                  <input aria-label="Primary Procurement Industry"
                    type="text"
                    value={companyInfo.category}
                    onChange={(e) => setCompanyInfo({ ...companyInfo, category: e.target.value })}
                    className={styles.input}
                  />
                </div>

                <button type="submit" className={styles.saveBtn}>
                  <Save size={16} /> Save Profile Changes
                </button>
              </form>

              {/* Account Preferences Card */}
              <div className={styles.card} style={{ marginTop: '1.5rem' }}>
                <h3 className={styles.cardTitle} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Bell size={18} color="#059669" /> Account Preferences &amp; Procurement Alerts
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '1rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.875rem', color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={preferences.emailRfqs}
                      onChange={(e) => setPreferences({ ...preferences, emailRfqs: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#059669' }}
                    />
                    <span>Notify immediately via email when sellers reply or counter-offer to RFQs</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.875rem', color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={preferences.smsDispatch}
                      onChange={(e) => setPreferences({ ...preferences, smsDispatch: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#059669' }}
                    />
                    <span>SMS &amp; WhatsApp dispatch tracking alerts for active freight orders</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.875rem', color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={preferences.categoryAlerts}
                      onChange={(e) => setPreferences({ ...preferences, categoryAlerts: e.target.checked })}
                      style={{ width: '16px', height: '16px', accentColor: '#059669' }}
                    />
                    <span>Alert me when verified new surplus lots are listed in my procurement categories</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Right: Delivery Addresses */}
            <div className={styles.sideCol}>
              <div className={styles.card}>
                <div className={styles.cardHeaderFlex}>
                  <h3 className={styles.cardTitle}>Saved Delivery Consignee Addresses</h3>
                </div>

                <div className={styles.addressList}>
                  {addresses.map((addr) => (
                    <div key={addr.id} className={styles.addressCard}>
                      <div className={styles.addrTop}>
                        <strong>{addr.title}</strong>
                        {addr.isDefault && <span className={styles.defaultPill}>Primary</span>}
                      </div>
                      <p className={styles.addrLine}>{addr.line1}</p>
                      <p className={styles.addrCity}>
                        {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                      <div className={styles.addrContact}>
                        <span>Contact: {addr.contactPerson} ({addr.contactPhone})</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className={styles.kycTrustBadge}>
                  <ShieldCheck size={20} className={styles.kycIcon} />
                  <div>
                    <strong>KYC &amp; Commercial Compliance Active</strong>
                    <p>Your enterprise entity is authorized to purchase surplus equipment and raw materials across India.</p>
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>
      </main>

      <Footer />
    </div>
  );
}
