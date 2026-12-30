import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MAPS_URL, REVIEWS, waUrl } from '../data/siteData';

export default function About() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    document.title = 'About | National Institute of Hatha Yoga, Jaipur';
  }, []);

  const current = REVIEWS[idx];
  const step = (delta) => setIdx((n) => (n + delta + REVIEWS.length) % REVIEWS.length);

  return (
    <>
      <section className="page-banner" aria-labelledby="about-title">
        <div className="wrap">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>About</span>
          </nav>
          <h1 id="about-title">About the Institute &amp; Leadership</h1>
          <p>
            Led by Yoga Acharya Prabhakar Shrivastava, known across Sodala, Jaipur as Universe
            Yoga since 2015.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap about-grid">
          <figure className="about-photo">
            <img
              src="/img/hall.avif"
              width="1075"
              height="799"
              alt="Group seated forward bend session led by NIHY in a large hall"
            />
            <figcaption>
              Group session conducted under the guidance of National Institute of Hatha Yoga.
            </figcaption>
          </figure>

          <div style={{ display: 'grid', gap: 16 }}>
            <div className="panel">
              <div className="panel-head">
                <h2>Institute Profile</h2>
              </div>
              <div className="panel-body" style={{ padding: 0 }}>
                <table className="contact-table">
                  <tbody>
                    <tr>
                      <th>Name</th>
                      <td>National Institute of Hatha Yoga (Universe Yoga)</td>
                    </tr>
                    <tr>
                      <th>Head</th>
                      <td>Yoga Acharya Prabhakar Shrivastava</td>
                    </tr>
                    <tr>
                      <th>Established</th>
                      <td>2015</td>
                    </tr>
                    <tr>
                      <th>Rating</th>
                      <td>4.9 / 5 across 61 Google Reviews</td>
                    </tr>
                    <tr>
                      <th>Location</th>
                      <td>Swej Farm Road, Sodala, Jaipur 302019</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="panel" id="reviews">
              <div className="panel-head">
                <h2>Student Reviews ({idx + 1} / {REVIEWS.length})</h2>
                <a href={MAPS_URL} target="_blank" rel="noopener noreferrer">
                  All on Google
                </a>
              </div>
              <div className="panel-body">
                <blockquote className="review-panel-quote">{current.quote}</blockquote>
                <p className="review-panel-author">{current.author}</p>
                <div className="review-controls">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => step(-1)}
                  >
                    ← Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-navy btn-sm"
                    onClick={() => step(1)}
                  >
                    Next →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-white" id="community" aria-labelledby="community-heading">
        <div className="wrap">
          <div className="sec-heading">
            <h2 id="community-heading">Membership &amp; Community Participation</h2>
          </div>
          <div className="community-grid">
            <article className="community-card">
              <div>
                <h3>Volunteer Members</h3>
                <p style={{ marginTop: 6 }}>
                  Contribute time to yoga camps, public demonstrations, assisting group sessions, or
                  supporting photography and office coordination.
                </p>
              </div>
              <Link className="btn btn-outline btn-sm" to="/contact?topic=Volunteer%20membership">
                Apply as Volunteer
              </Link>
            </article>

            <article className="community-card">
              <div>
                <h3>Life Members</h3>
                <p style={{ marginTop: 6 }}>
                  Join the institute once and remain part of the NIHY community. Contact the office
                  for membership terms and details.
                </p>
              </div>
              <Link className="btn btn-outline btn-sm" to="/contact?topic=Life%20membership">
                Enquire Membership
              </Link>
            </article>

            <article className="community-card">
              <div>
                <h3>Donate &amp; NGO Support</h3>
                <p style={{ marginTop: 6 }}>
                  Support community yoga work of NIHY and its NGO. Official payment details and
                  receipts are issued directly by the institute.
                </p>
              </div>
              <a
                className="btn btn-saffron btn-sm"
                href={waUrl(
                  'Namaste, I would like to donate to NIHY. Please share official NGO and payment details.'
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                Message to Donate
              </a>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
