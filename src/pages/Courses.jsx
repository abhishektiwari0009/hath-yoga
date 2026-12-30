import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { SYLLABUS_ITEMS, waUrl } from '../data/siteData';

export default function Courses() {
  useEffect(() => {
    document.title = 'Courses & Certification | National Institute of Hatha Yoga, Jaipur';
  }, []);

  return (
    <>
      <section className="page-banner" aria-labelledby="courses-title">
        <div className="wrap">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Courses</span>
          </nav>
          <h1 id="courses-title">Courses &amp; Certification Programmes</h1>
          <p>
            Choose between our 200 Hours Teacher Training Course and 3 Months Certification in
            hatha yoga. Batch dates and fees are shared directly on enquiry.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap courses-grid">
          <article className="course-card is-featured">
            <div className="course-card-body">
              <span className="course-badge">Teacher Training Programme</span>
              <h2>200 Hours TTC</h2>
              <p>
                Designed for regular practitioners who want to teach hatha yoga confidently: daily
                practical training, study of classical texts, applied anatomy, and supervised group
                teaching sessions.
              </p>
              <ul className="check-list">
                <li>Daily posture practice with props (ropes, straps, blocks, hammocks)</li>
                <li>Theory classes covering Hatha Yoga Pradipika and anatomy</li>
                <li>Practical class sequencing and teaching experience before completion</li>
              </ul>
              <div className="hero-actions" style={{ marginTop: 'auto' }}>
                <Link className="btn btn-saffron" to="/contact?topic=200%20Hours%20TTC">
                  Apply / Ask Fees
                </Link>
                <a
                  className="btn btn-outline"
                  href={waUrl('Namaste, please share 200 Hours TTC dates and fees.')}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp Enquiry
                </a>
              </div>
            </div>
          </article>

          <article className="course-card">
            <div className="course-card-body">
              <span className="course-badge">Foundation Programme</span>
              <h2>3 Months Certification</h2>
              <p>
                Build a strong foundation in hatha yoga without leaving work or college. Classes
                are evenly paced across three months covering core postures, breath work, and
                relaxation.
              </p>
              <ul className="check-list">
                <li>Suitable for beginners and returning yoga practitioners</li>
                <li>Core asanas, pranayama sequence, and guided relaxation</li>
                <li>Recommended preparatory step before enrolling in 200 Hours TTC</li>
              </ul>
              <div className="hero-actions" style={{ marginTop: 'auto' }}>
                <Link className="btn btn-navy" to="/contact?topic=3%20Months%20Certification">
                  Apply / Ask Fees
                </Link>
                <Link className="btn btn-outline" to="/classes">
                  See Daily Classes
                </Link>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section className="section section-white" id="syllabus" aria-labelledby="syllabus-heading">
        <div className="wrap">
          <div className="sec-heading">
            <h2 id="syllabus-heading">Course Syllabus Outline (8 Core Subjects)</h2>
          </div>
          <div className="syllabus-grid">
            {SYLLABUS_ITEMS.map((item, i) => (
              <div key={item.title} className="syllabus-card">
                <h3>
                  {i + 1}. {item.title}
                </h3>
                <p>{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
