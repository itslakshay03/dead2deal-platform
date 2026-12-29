import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BadgeCheck, Building2, ChevronRight, Clock3, MapPin, Package, ShieldCheck, Star, TrendingUp } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import ProductCard from '../../components/ui/ProductCard';
import { getProductsBySeller } from '../../data/products';
import { getSellerById, formatMemberSince } from '../../data/sellers';
import styles from './PublicSellerProfilePage.module.css';

export default function PublicSellerProfilePage() {
  const { sellerId } = useParams();
  const seller = useMemo(() => getSellerById(sellerId), [sellerId]);
  const listings = useMemo(
    () => getProductsBySeller(sellerId).filter((product) => product.status === 'Live'),
    [sellerId],
  );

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
          <strong>{seller.companyName}</strong>
        </nav>

        <section className={styles.profileCard}>
          <div className={styles.identity}>
            <div className={styles.avatar} style={{ background: seller.logoColor }} aria-hidden="true">{seller.logoInitials}</div>
            <div>
              <div className={styles.nameRow}>
                <h1>{seller.companyName}</h1>
                {seller.verified && <span><BadgeCheck size={15} /> Verified Business</span>}
              </div>
              <p className={styles.businessType}>{seller.businessType}</p>
              <div className={styles.meta}>
                <span><MapPin size={14} /> {seller.location?.display}</span>
                <span><Clock3 size={14} /> Member since {formatMemberSince(seller.memberSince)}</span>
                {seller.rating && <span className={styles.rating}><Star size={14} fill="currentColor" /> {seller.rating.toFixed(1)} seller rating</span>}
              </div>
            </div>
          </div>

          <div className={styles.stats}>
            <div><Package size={19} /><strong>{seller.totalListings}</strong><span>Total Listings</span></div>
            {seller.responseRate && <div><TrendingUp size={19} /><strong>{seller.responseRate}</strong><span>Response Rate</span></div>}
            {seller.avgResponseTime && <div><Clock3 size={19} /><strong>{seller.avgResponseTime}</strong><span>Average Response</span></div>}
          </div>
        </section>

        <div className={styles.contentGrid}>
          <section className={styles.card}>
            <h2>About the Seller</h2>
            <p>{seller.description}</p>
            {seller.primaryCategories?.length > 0 && (
              <div className={styles.categories}>
                <strong>Primary Categories</strong>
                <div>{seller.primaryCategories.map((category) => <span key={category}>{category}</span>)}</div>
              </div>
            )}
          </section>
          <aside className={styles.card}>
            <h2>Business Verification</h2>
            <div className={styles.verification}><ShieldCheck size={20} /><span><strong>{seller.verified ? 'KYC Verified' : 'Verification Pending'}</strong><small>Business identity status on Dead2Deal</small></span></div>
            {seller.gstin && <div className={styles.verification}><Building2 size={20} /><span><strong>GSTIN on Record</strong><small>{seller.gstin}</small></span></div>}
          </aside>
        </div>

        <section className={styles.listingsSection}>
          <div className={styles.sectionHeader}>
            <div><h2>Active Listings</h2><p>Current inventory listed by {seller.companyName}</p></div>
            <span>{listings.length} {listings.length === 1 ? 'listing' : 'listings'}</span>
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
