import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './CookieConsent.module.css';

const KEY = 'd2d_cookie_choice';

/**
 * The cookie banner, asked once.
 *
 * This platform sets one session cookie to keep you signed in and keeps your cart and wishlist in
 * local storage. There is no advertising or tracking pixel, so the banner says that plainly and
 * records the answer rather than pretending to switch trackers on and off.
 */
export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setVisible(true);
    } catch {
      // Storage blocked: the site still works, and a banner that cannot remember the answer
      // would nag on every page.
    }
  }, []);

  const choose = (choice) => {
    try {
      localStorage.setItem(KEY, choice);
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className={styles.bar} role="region" aria-label="Cookie notice">
      <div className={styles.inner}>
        <p className={styles.text}>
          This site keeps one session cookie so you stay signed in, and your cart and wishlist in
          this browser. No advertising or tracking cookies are used.{' '}
          <Link to="/cookies" className={styles.link}>Read the cookie policy</Link>.
        </p>
        <div className={styles.actions}>
          <button type="button" className={styles.decline} onClick={() => choose('essential')}>
            Essential only
          </button>
          <button type="button" className={styles.accept} onClick={() => choose('accepted')}>
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
