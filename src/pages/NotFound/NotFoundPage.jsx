import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package, Home, LifeBuoy } from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import { usePageMeta } from '../../hooks/usePageMeta';
import styles from './NotFoundPage.module.css';

/**
 * The page a wrong or dead link lands on. It exists inside the app so the header, the footer and
 * the way back are all still there: a bare "Not Found" on a blank screen reads like the site is
 * broken, not like the link was wrong.
 */
export default function NotFoundPage() {
  usePageMeta({
    title: 'Page not found | Dead2Deal',
    description: 'That page does not exist on Dead2Deal. Browse the marketplace or head back to the home page.',
  });

  return (
    <>
      <PublicNavbar />
      <main className={styles.page}>
        <div className={styles.card}>
          <span className={styles.code}>404</span>
          <h1 className={styles.title}>This page does not exist</h1>
          <p className={styles.body}>
            The link may be old, or the listing it pointed at may have been taken down. Nothing is
            broken on your side.
          </p>

          <div className={styles.actions}>
            <Link to="/marketplace" className={styles.primary}>
              <Package size={16} /> Browse the marketplace <ArrowRight size={16} />
            </Link>
            <Link to="/" className={styles.secondary}>
              <Home size={16} /> Home
            </Link>
            <Link to="/contact" className={styles.secondary}>
              <LifeBuoy size={16} /> Contact us
            </Link>
          </div>

          <p className={styles.hint}>
            Looking for something you saw earlier? Your <Link to="/wishlist">saved watchlist</Link> and{' '}
            <Link to="/orders">orders</Link> are still where you left them.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
