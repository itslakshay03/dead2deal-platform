import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BadgeCheck, Building2, ChevronRight, Clock3, MapPin, Package, ShieldCheck, Star, TrendingUp } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import ProductCard from '../../components/ui/ProductCard';
import { fetchSellerProfile } from '../../services/marketplaceService';
import styles from './PublicSellerProfilePage.module.css';

export default function PublicSellerProfilePage() {
  const { sellerId } = useParams();
  const [state, setState] = useState({ loading: true, seller: null, record: null, listings: [], error: null, missing: false });

  useEffect(() => {
    let cancelled = false;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    fetchSellerProfile(sellerId)
      .then((res) => {
        if (cancelled) return;
        setState({ loading: false, seller: res.seller, record: res.record, listings: res.products, error: null, missing: false });
      })
      .catch((err) => {
        if (cancelled) return;
        const missing = /404|not found/i.test(err?.message || '');
        setState({ loading: false, seller: null, record: null, listings: [], error: err?.message || 'Could not load this seller.', missing });
      });
    return () => { cancelled = true; };
  }, [sellerId]);

  const { seller, record, listings, loading, error, missing } = state;

  if (loading) {
    return (
      <div className={styles.page}>
        <PublicNavbar variant="marketplace" />
        <main className={styles.notFound}>
          <Building2 size={48} />
          <h1>Loading seller…</h1>
        </main>
        <Footer />
      </div>
    );
  }

  if (error && !missing) {
    return (
      <div className={styles.page}>
        <PublicNavbar variant="marketplace" />
        <main className={styles.notFound}>
          <Building2 size={48} />
          <h1>This seller cannot load right now</h1>
          <p>{error}</p>
          <Link to="/marketplace">Return to Marketplace</Link>
        </main>
        <Footer />
      </div>
    );
  }

  if (!seller) {
    return (
      <div className={styles.page}>
        <PublicNavbar variant="marketplace" />
        <main className={styles.notFound}>
          <Building2 size={48} />
          <h1>Seller Not Found</h1>
          <p>This seller profile is unavailable or the link is incorrect.</p>
          <Link to="/marketplace">Return to Marketplace</Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <PublicNavbar variant="marketplace" />
      <main className={styles.main}>
        <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
          <Link to="/">Home</Link><ChevronRight size={14} />
          <Link to="/marketplace">Marketplace</Link><ChevronRight size={14} />
          <span>Seller Profile</span><ChevronRight size={14} />
          <strong>{seller.name}</strong>
        </nav>

        <section className={styles.profileCard}>
          <div className={styles.identity}>
            <div className={styles.avatar} aria-hidden="true">{seller.name.slice(0, 2).toUpperCase()}</div>
            <div>
              <div className={styles.nameRow}>
                <h1>{seller.name}</h1>
                {seller.isVerified
                  ? <span><BadgeCheck size={15} /> Verified Business</span>
                  : <span className={styles.pendingBadge}>Verification not completed</span>}
              </div>
              <div className={styles.meta}>
                <span><MapPin size={14} /> {[seller.city, seller.state].filter(Boolean).join(', ') || 'Location not given'}</span>
                <span><Clock3 size={14} /> Member since {new Date(seller.memberSince).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</span>
              </div>
            </div>
          </div>

          <div className={styles.stats}>
            <div><Package size={19} /><strong>{record.activeListings}</strong><span>Live Listings</span></div>
            <div><TrendingUp size={19} /><strong>{record.ordersCompleted} of {record.ordersTotal}</strong><span>Orders Completed</span></div>
            <div>
              <Star size={19} />
              <strong>{record.completionRate === null ? 'No orders yet' : `${record.completionRate}%`}</strong>
              <span>Completion Rate</span>
            </div>
          </div>
        </section>

        <div className={styles.contentGrid}>
          <section className={styles.card}>
            <h2>About the Seller</h2>
            <p>
              {seller.name} sells on Dead2Deal from {[seller.city, seller.state].filter(Boolean).join(', ') || 'a location not yet given'}.
              {record.ordersTotal === 0
                ? ' No order has been placed with this seller on Dead2Deal yet, so there is no trading record to show.'
                : ` ${record.ordersCompleted} of ${record.ordersTotal} orders placed through Dead2Deal have been completed.`}
            </p>
          </section>
          <aside className={styles.card}>
            <h2>Business Verification</h2>
            <div className={styles.verification}>
              <ShieldCheck size={20} />
              <span>
                <strong>{seller.isVerified ? 'KYC Verified' : 'Verification not completed'}</strong>
                <small>
                  {seller.isVerified
                    ? 'Business identity checked by Dead2Deal'
                    : `Current state: ${String(seller.verificationStatus || 'unverified').toLowerCase()}. Buyers see this before they deal with the seller.`}
                </small>
              </span>
            </div>
          </aside>
        </div>

        <section className={styles.listingsSection}>
          <div className={styles.sectionHeader}>
            <div><h2>Active Listings</h2><p>Current inventory listed by {seller.name}</p></div>
            <span>{record.activeListings} {record.activeListings === 1 ? 'listing' : 'listings'}</span>
          </div>
          {listings.length > 0 ? (
            <div className={styles.listingsGrid}>{listings.map((product) => <ProductCard key={product.id} product={product} />)}</div>
          ) : <div className={styles.emptyState}>This seller has no active listings.</div>}
        </section>
      </main>
      <Footer />
    </div>
  );
}
