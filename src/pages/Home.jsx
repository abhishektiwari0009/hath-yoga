import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  MAPS_URL,
  PHONE_DISPLAY,
  PHONE_RAW,
  REVIEWS,
  waUrl,
} from '../data/siteData';

export default function Home() {
  useEffect(() => {
    document.title = 'National Institute of Hatha Yoga, Jaipur';
  }, []);

  return (
    <>
      {/* Hero Banner */}
      <section className="hero-banner" aria-labelledby="hero-title">
        <div className="wrap hero-grid">
          <div className="hero-content">
            <h1 id="hero-title">Traditional Hatha Yoga, Training &amp; Daily Practice in Jaipur</h1>
            <p>
              National Institute of Hatha Yoga (known across Sodala as Universe Yoga) provides
              200 Hours Teacher Training, 3 Months Certification, and daily guided classes under
              Yoga Acharya Prabhakar Shrivastava since 2015.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-saffron" to="/courses">
                View Courses &amp; TTC
              </Link>
              <Link className="btn btn-outline-light" to="/classes">
                Browse 14 Class Styles
              </Link>
            </div>
          </div>

          <figure className="hero-photo">
            <img
              src="/img/hero.avif"
              width="2064"
              height="1152"
              fetchPriority="high"
              alt="Meditation under a carved sandstone arch overlooking misty hills at sunrise"
            />
          </figure>
        </div>
      </section>

      {/* Notice / Motto Strip */}
      <div className="notice-strip" role="region" aria-label="Institute motto and admissions note">
        <div className="wrap notice-inner">
          <span className="notice-tag">Motto</span>
          <span className="notice-deva" lang="sa">
            चले वाते चलं चित्तं निश्चले निश्चलं भवेत्
          </span>
          <span>
            “When the breath moves, the mind moves; when the breath is still, the mind is still.”
            (Hatha Yoga Pradipika, 2.2)
          </span>
        </div>
      </div>

      {/* Stats Row */}
      <section className="section" aria-label="Institute highlights">
        <div className="wrap stats-grid">
          <div className="stat-card">
            <strong>2015</strong>
            <span>Year Established</span>
          </div>
          <div className="stat-card">
            <strong>4.9 / 5</strong>
            <span>Google Rating</span>
          </div>
          <div className="stat-card">
            <strong>61</strong>
            <span>Verified Student Reviews</span>
          </div>
          <div className="stat-card">
            <strong>14</strong>
            <span>Yoga Class Styles</span>
          </div>
        </div>
      </section>

      {/* Main Portal Grid (2/3 Content + 1/3 Sidebar) */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap portal-grid">
          <div className="portal-main">
            {/* Programmes */}
            <div className="panel">
              <div className="panel-head">
                <h2>Certification Programmes</h2>
                <Link to="/courses">View Full Details</Link>
              </div>
              <div className="panel-body course-mini-grid">
                <article className="course-mini">
                  <div>
                    <h3>200 Hours TTC</h3>
                    <p style={{ marginTop: 6 }}>
                      Comprehensive teacher training covering asana, pranayama, classical texts,
                      anatomy, and guided teaching practice.
                    </p>
                  </div>
                  <Link className="btn btn-navy btn-sm" to="/contact?topic=200%20Hours%20TTC">
                    Enquire / Apply
                  </Link>
                </article>

                <article className="course-mini">
                  <div>
                    <h3>3 Months Certification</h3>
                    <p style={{ marginTop: 6 }}>
                      Structured foundation course in hatha yoga, breath work, and relaxation for
                      beginners and returning students.
                    </p>
                  </div>
                  <Link
                    className="btn btn-navy btn-sm"
                    to="/contact?topic=3%20Months%20Certification"
                  >
                    Enquire / Apply
                  </Link>
                </article>
              </div>
            </div>

            {/* About + Review */}
            <div className="panel">
              <div className="panel-head">
                <h2>About the Institute</h2>
                <Link to="/about">Read More</Link>
              </div>
              <div className="panel-body">
                <p>
                  Located at A-30, Swej Farm Road, Sodala, Jaipur, our carpeted yogshala is
                  equipped with ropes, straps, blocks, and aerial hammocks so postures can be
                  learned step by step with proper alignment. Under the guidance of{' '}
                  <strong>Yoga Acharya Prabhakar Shrivastava</strong>, classes range from beginner
                  foundations to advanced and therapeutic practice.
                </p>

                <div className="review-box">
                  <blockquote>{REVIEWS[0].quote}</blockquote>
                  <p>{REVIEWS[0].author}</p>
                </div>
              </div>
            </div>
          </div>

          <aside className="portal-side">
            {/* Quick Links */}
            <div className="panel">
              <div className="panel-head">
                <h3>Quick Links</h3>
              </div>
              <div className="panel-body" style={{ paddingTop: 6, paddingBottom: 6 }}>
                <ul className="quick-links">
                  <li><Link to="/courses">200 Hours TTC &amp; Syllabus <span>→</span></Link></li>
                  <li><Link to="/classes">Daily Classes Directory (14) <span>→</span></Link></li>
                  <li><Link to="/about">Yoga Acharya &amp; Reviews <span>→</span></Link></li>
                  <li><Link to="/about#community">Volunteer &amp; Life Membership <span>→</span></Link></li>
                  <li><Link to="/gallery">Yogshala Photo Gallery <span>→</span></Link></li>
                  <li><Link to="/portal">Download Course Certificates <span>→</span></Link></li>
                  <li><Link to="/contact">Enquiry &amp; Directions <span>→</span></Link></li>
                </ul>
              </div>
            </div>

            {/* Office Hours & Contact */}
            <div className="panel">
              <div className="panel-head">
                <h3>Institute Contact</h3>
              </div>
              <div className="panel-body">
                <dl className="info-kv">
                  <div>
                    <dt>Address</dt>
                    <dd>
                      A-30, Swej Farm Road, Opposite Biz Bazaar, Sodala, Jaipur, Rajasthan 302019
                    </dd>
                  </div>
                  <div>
                    <dt>Phone / WhatsApp</dt>
                    <dd>
                      <a
                        href={`tel:+${PHONE_RAW}`}
                        style={{ fontWeight: 700, color: 'var(--navy)' }}
                      >
                        {PHONE_DISPLAY}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt>Timings</dt>
                    <dd>Monday to Friday, 6:00 AM – 7:00 PM</dd>
                  </div>
                  <div>
                    <dt>Payment Modes</dt>
                    <dd>Cash, UPI, Cards &amp; Cheques</dd>
                  </div>
                </dl>
                <div className="hero-actions" style={{ marginTop: 14 }}>
                  <a
                    className="btn btn-saffron btn-sm"
                    href={waUrl('Namaste, I am interested in joining NIHY Jaipur.')}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp Us
                  </a>
                  <a
                    className="btn btn-outline btn-sm"
                    href={MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open Map
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Compact Photo Strip */}
      <section className="section section-white" aria-labelledby="gallery-strip-title">
        <div className="wrap">
          <div className="sec-heading">
            <h2 id="gallery-strip-title">Activities &amp; Yogshala Glimpses</h2>
            <Link to="/gallery">View Full Gallery →</Link>
          </div>
          <div className="photo-strip">
            <Link className="strip-card" to="/gallery">
              <img src="/img/wall.avif" alt="Supported backbend along the wall" loading="lazy" />
              <span>Wall Rope Practice</span>
            </Link>
            <Link className="strip-card" to="/gallery">
              <img src="/img/aerial.avif" alt="Aerial hammock yoga" loading="lazy" />
              <span>Aerial Hammock Session</span>
            </Link>
            <Link className="strip-card" to="/gallery">
              <img src="/img/acro.avif" alt="Partner balance yoga" loading="lazy" />
              <span>Partner Balance Yoga</span>
            </Link>
            <Link className="strip-card" to="/gallery">
              <img src="/img/stage.avif" alt="Public stage demonstration in Jaipur" loading="lazy" />
              <span>Public Demonstrations</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
