import React, { useEffect, useState } from 'react';
import { ZoomIn, PlayCircle, ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import styles from './ImageGallery.module.css';

/**
 * ImageGallery — product image gallery with thumbnail navigation.
 * Accepts images[] array and optional hasVideo flag.
 * Duplicates thumbnails when fewer than 4 images exist, which is
 * realistic behaviour for a prototype / MVP marketplace.
 */
export default function ImageGallery({
  images = [],
  hasVideo = false,
  productTitle = '',
  condition = '',
  wishlisted = false,
  onWishlistToggle,
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setActiveIdx(0);
    setZoomed(false);
  }, [productTitle]);

  // A listing with no photo shows no photo. A stock warehouse image is a picture of goods
  // nobody has seen, on a page that is making a claim about this listing.
  const safeImages = images.filter(Boolean);
  const hasImages = safeImages.length > 0;
  const thumbItems = safeImages.map((src) => ({ src, isVideo: false }));
  if (hasVideo) thumbItems.push({ src: safeImages[0], isVideo: true });

  const handlePrev = () => setActiveIdx(i => (i === 0 ? thumbItems.length - 1 : i - 1));
  const handleNext = () => setActiveIdx(i => (i === thumbItems.length - 1 ? 0 : i + 1));

  const activeSrc = thumbItems[activeIdx]?.src || images[0];

  return (
    <>
      <div className={styles.gallery}>
        {/* ── Main Image ── */}
        <div className={styles.mainImageWrap}>
          {hasImages ? (
            <img
              src={activeSrc}
              alt={`${productTitle} — view ${activeIdx + 1}`}
              className={styles.mainImage}
              onError={e => {
                e.target.style.visibility = 'hidden';
              }}
            />
          ) : (
            <div
              style={{
                width: '100%',
                aspectRatio: '16 / 9',
                background: '#eef2f7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#94a3b8',
                fontSize: 13,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              No photo
            </div>
          )}
          {condition && <span className={styles.conditionBadge}>{condition}</span>}
          {onWishlistToggle && (
            <button
              className={`${styles.wishlistBtn} ${wishlisted ? styles.wishlistActive : ''}`}
              onClick={onWishlistToggle}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              aria-pressed={wishlisted}
              type="button"
            >
              <Heart size={19} fill={wishlisted ? 'currentColor' : 'none'} />
            </button>
          )}
          {/* Navigation arrows */}
          <button
            className={`${styles.navBtn} ${styles.navBtnLeft}`}
            onClick={handlePrev}
            aria-label="Previous image"
            type="button"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            className={`${styles.navBtn} ${styles.navBtnRight}`}
            onClick={handleNext}
            aria-label="Next image"
            type="button"
          >
            <ChevronRight size={20} />
          </button>
          {/* Zoom hint and counter only make sense when there is a photo to look at. */}
          {hasImages && (
            <>
              <button
                className={styles.zoomBtn}
                onClick={() => setZoomed(true)}
                aria-label="Zoom image"
                type="button"
              >
                <ZoomIn size={16} />
              </button>
              <span className={styles.counter}>{activeIdx + 1} / {thumbItems.length}</span>
            </>
          )}
        </div>

        {/* ── Thumbnails ── */}
        {hasImages && (
        <div className={styles.thumbsRow} role="list" aria-label="Product images">
          {thumbItems.map((item, idx) => (
            <button
              key={idx}
              className={`${styles.thumb} ${idx === activeIdx ? styles.thumbActive : ''}`}
              onClick={() => setActiveIdx(idx)}
              aria-label={item.isVideo ? 'Play video' : `View image ${idx + 1}`}
              aria-pressed={idx === activeIdx}
              type="button"
              role="listitem"
            >
              <img
                src={item.src}
                alt=""
                className={styles.thumbImg}
                loading="lazy"
                onError={e => {
                  e.target.style.visibility = 'hidden';
                }}
              />
              {item.isVideo && (
                <span className={styles.videoOverlay} aria-hidden="true">
                  <PlayCircle size={22} />
                </span>
              )}
            </button>
          ))}
        </div>
        )}
      </div>

      {/* ── Zoom Lightbox ── */}
      {zoomed && (
        <div
          className={styles.lightboxOverlay}
          onClick={() => setZoomed(false)}
          role="dialog"
          aria-label="Image zoom"
          aria-modal="true"
        >
          <img
            src={activeSrc}
            alt={`${productTitle} — zoomed`}
            className={styles.lightboxImage}
            onClick={e => e.stopPropagation()}
            onError={e => {
              e.target.style.visibility = 'hidden';
            }}
          />
          <button
            className={styles.lightboxClose}
            onClick={() => setZoomed(false)}
            aria-label="Close zoom"
            type="button"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}
