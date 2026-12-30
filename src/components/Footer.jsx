import { Link } from 'react-router-dom';
import { MAPS_URL, PHONE_DISPLAY, PHONE_RAW, waUrl } from '../data/siteData';

export default function Footer() {
  const scrollTop = (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Link className="footer-logo" to="/">
            <img
              src="/img/logo.webp"
              alt="National Institute of Hatha Yoga seal"
              width="52"
              height="50"
            />
            <div>
              <strong>National Institute of Hatha Yoga</strong>
              <span>Universe Yoga · Sodala, Jaipur · Est. 2015</span>
            </div>
          </Link>
          <p className="footer-desc">
            Promoting authentic hatha yoga, pranayama, therapeutic yoga, and teacher certification
            in Jaipur under the guidance of Yoga Acharya Prabhakar Shrivastava.
          </p>
          <p className="footer-mantra" lang="sa">
            ॐ शान्तिः शान्तिः शान्तिः
          </p>
        </div>

        <div className="footer-col">
          <h3>Important Links</h3>
          <ul>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/courses">Courses &amp; 200 Hr TTC</Link></li>
            <li><Link to="/classes">Daily Classes (14 Styles)</Link></li>
            <li><Link to="/about">About &amp; Acharya</Link></li>
            <li><Link to="/gallery">Photo Gallery</Link></li>
            <li><Link to="/contact">Contact &amp; Enquiry</Link></li>
            <li><Link to="/login">Member Login &amp; Certificates</Link></li>
            <li><Link to="/signup">Member Sign Up</Link></li>
          </ul>
        </div>

        <div className="footer-col">
          <h3>Contact Information</h3>
          <address className="footer-address">
            <p>
              <strong>Address:</strong> A-30, Swej Farm Road, Opposite Biz Bazaar, Sunder Singh
              Bhandari Nagar, Ganesh Nagar, Sodala, Jaipur, Rajasthan 302019
            </p>
            <p>
              <strong>Phone:</strong>{' '}
              <a href={`tel:+${PHONE_RAW}`}>{PHONE_DISPLAY}</a>
            </p>
            <p>
              <strong>Office Hours:</strong> Monday to Friday, 6:00 AM – 7:00 PM
            </p>
            <p>
              <strong>Payments:</strong> Cash, UPI, Cards &amp; Cheques
            </p>
          </address>
          <div className="footer-actions">
            <a
              className="btn btn-saffron btn-sm"
              href={waUrl('Namaste, I would like to know more about NIHY Jaipur.')}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp Us
            </a>
            <a
              className="btn btn-outline-light btn-sm"
              href={MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Google Maps
            </a>
          </div>
        </div>
      </div>

      <div className="footer-bottom-bar">
        <div className="wrap footer-bottom-inner">
          <p>© {new Date().getFullYear()} National Institute of Hatha Yoga, Jaipur. All Rights Reserved.</p>
          <a href="#top" onClick={scrollTop} className="back-top">
            Back to Top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
