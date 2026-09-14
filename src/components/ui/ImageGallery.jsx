import React, { useState } from 'react';
import { ZoomIn, PlayCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import styles from './ImageGallery.module.css';

/**
 * ImageGallery — product image gallery with thumbnail navigation.
 * Accepts images[] array and optional hasVideo flag.
 * Duplicates thumbnails when fewer than 4 images exist, which is
 * realistic behaviour for a prototype / MVP marketplace.
 */
export default function ImageGallery({ images = [], hasVideo = false, productTitle = '' }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  // Always show at least 4 thumbs (repeat source images cyclically)
  const thumbCount = Math.max(4, images.length);
  const thumbImages = Array.from({ length: thumbCount }, (_, i) => images[i % images.length]);

  // Add a "video" thumb at position 3 if hasVideo
  const thumbItems = thumbImages.map((src, i) => ({
    src,
    isVideo: hasVideo && i === 3,
  }));

  const handlePrev = () => setActiveIdx(i => (i === 0 ? thumbItems.length - 1 : i - 1));
  const handleNext = () => setActiveIdx(i => (i === thumbItems.length - 1 ? 0 : i + 1));

  const activeSrc = thumbItems[activeIdx]?.src || images[0];

  return (
    <>
      <div className={styles.gallery}>
        {/* ── Main Image ── */}
        <div className={styles.mainImageWrap}>
          <img
            src={activeSrc}
            alt={`${productTitle} — view ${activeIdx + 1}`}
            className={styles.mainImage}
            onError={e => {
              e.target.src = 'https://images.unsplash.com/photo-1553413077-190dd305871c?w=800&q=60';
            }}
          />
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
          {/* Zoom hint */}
          <button
            className={styles.zoomBtn}
            onClick={() => setZoomed(true)}
            aria-label="Zoom image"
            type="button"
          >
            <ZoomIn size={16} />
          </button>
          {/* Image counter */}
          <span className={styles.counter}>{activeIdx + 1} / {thumbItems.length}</span>
        </div>

        {/* ── Thumbnails ── */}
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
                  e.target.src = 'https://images.unsplash.com/photo-1553413077-190dd305871c?w=100&q=60';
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
              e.target.src = 'https://images.unsplash.com/photo-1553413077-190dd305871c?w=1200&q=80';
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
