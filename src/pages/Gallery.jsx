import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { GALLERY_ITEMS } from '../data/siteData';

export default function Gallery() {
  const photos = useMemo(
    () => GALLERY_ITEMS.filter((item) => item.type === 'photo'),
    []
  );
  const [activeIdx, setActiveIdx] = useState(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    document.title = 'Photo Gallery | National Institute of Hatha Yoga, Jaipur';
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activeIdx !== null && !dialog.open) {
      dialog.showModal();
    } else if (activeIdx === null && dialog.open) {
      dialog.close();
    }
  }, [activeIdx]);

  const move = (delta) =>
    setActiveIdx((i) => (i === null ? 0 : (i + delta + photos.length) % photos.length));

  const current = activeIdx !== null ? photos[activeIdx] : null;

  return (
    <>
      <section className="page-banner" aria-labelledby="gallery-title">
        <div className="wrap">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Gallery</span>
          </nav>
          <h1 id="gallery-title">Yogshala Photo Gallery</h1>
          <p>
            Select any photograph to enlarge it. Daily classes, props workshops, aerial hammocks,
            and public yoga demonstrations across Jaipur.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap gallery-grid">
          {photos.map((item, i) => (
            <button
              key={item.src}
              type="button"
              className="gal-card"
              onClick={() => setActiveIdx(i)}
              aria-label={`Open photo: ${item.alt}`}
            >
              <img
                src={item.src}
                width={item.width}
                height={item.height}
                loading={item.lazy ? 'lazy' : undefined}
                alt={item.alt}
              />
              <span>{item.alt}</span>
            </button>
          ))}
        </div>
      </section>

      <dialog
        ref={dialogRef}
        className="lightbox"
        aria-label="Photo viewer"
        onClose={() => setActiveIdx(null)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setActiveIdx(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') move(1);
          if (e.key === 'ArrowLeft') move(-1);
        }}
      >
        {current && (
          <>
            <img src={current.src} alt={current.alt} />
            <p>{current.alt}</p>
            <div className="lb-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => move(-1)}>
                ← Previous
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => move(1)}>
                Next →
              </button>
              <button
                type="button"
                className="btn btn-navy btn-sm"
                onClick={() => setActiveIdx(null)}
              >
                Close
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
