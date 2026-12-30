import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CONTACT_TOPICS, MAPS_URL, PHONE_DISPLAY, PHONE_RAW, waUrl } from '../data/siteData';

export default function Contact() {
  const [searchParams] = useSearchParams();
  const initialTopic = (() => {
    const param = searchParams.get('topic');
    if (!param) return CONTACT_TOPICS[0];
    return (
      CONTACT_TOPICS.find((t) => t.toLowerCase().includes(param.toLowerCase())) ||
      CONTACT_TOPICS[0]
    );
  })();

  const [name, setName] = useState('');
  const [topic, setTopic] = useState(initialTopic);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [prepared, setPrepared] = useState('');
  const readyRef = useRef(null);
  const nameRef = useRef(null);

  useEffect(() => {
    document.title = 'Contact Us | National Institute of Hatha Yoga, Jaipur';
  }, []);

  useEffect(() => {
    setTopic(initialTopic);
  }, [initialTopic]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter your name.');
      setPrepared('');
      nameRef.current?.focus();
      return;
    }
    setError('');
    const note = message.trim();
    const text = `Namaste, I am ${trimmed}. I would like to ask about: ${topic}.${note ? `\n${note}` : ''}`;
    setPrepared(text);
    setTimeout(() => readyRef.current?.focus(), 0);
  };

  const resetReady = () => {
    if (prepared) setPrepared('');
  };

  return (
    <>
      <section className="page-banner" aria-labelledby="contact-title">
        <div className="wrap">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Contact</span>
          </nav>
          <h1 id="contact-title">Contact &amp; Enquiry</h1>
          <p>
            Submit an enquiry to prepare a WhatsApp message, call us directly, or visit the
            yogshala on Swej Farm Road, Sodala, Jaipur.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap contact-grid">
          <div className="panel">
            <div className="panel-head">
              <h2>Online Enquiry Form</h2>
            </div>
            <div className="panel-body">
              <form className="enquiry-form" noValidate onSubmit={handleSubmit}>
                <div className="field">
                  <label htmlFor="f-name">Your Full Name *</label>
                  <input
                    ref={nameRef}
                    id="f-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      resetReady();
                    }}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="f-topic">Subject of Enquiry</label>
                  <select
                    id="f-topic"
                    value={topic}
                    onChange={(e) => {
                      setTopic(e.target.value);
                      resetReady();
                    }}
                  >
                    {CONTACT_TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="f-msg">Message (Optional)</label>
                  <textarea
                    id="f-msg"
                    rows="4"
                    value={message}
                    placeholder="Preferred batch timing, experience level, or any health note"
                    onChange={(e) => {
                      setMessage(e.target.value);
                      resetReady();
                    }}
                  />
                </div>

                <p className="form-err" role="alert">
                  {error}
                </p>

                <div>
                  <button type="submit" className="btn btn-saffron">
                    Prepare WhatsApp Message
                  </button>
                </div>

                {prepared && (
                  <div ref={readyRef} className="form-ready" tabIndex={-1}>
                    <p>{prepared}</p>
                    <div>
                      <a
                        className="btn btn-navy btn-sm"
                        href={waUrl(prepared)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open in WhatsApp
                      </a>
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Official Contact Details</h2>
            </div>
            <div className="panel-body" style={{ padding: 0 }}>
              <table className="contact-table">
                <tbody>
                  <tr>
                    <th>Institute</th>
                    <td>National Institute of Hatha Yoga (Universe Yoga)</td>
                  </tr>
                  <tr>
                    <th>Address</th>
                    <td>
                      A-30, Swej Farm Road, Opposite Biz Bazaar, Sunder Singh Bhandari Nagar,
                      Ganesh Nagar, Sodala, Jaipur, Rajasthan 302019
                    </td>
                  </tr>
                  <tr>
                    <th>Phone</th>
                    <td>
                      <a
                        href={`tel:+${PHONE_RAW}`}
                        style={{ color: 'var(--navy)', fontWeight: 700 }}
                      >
                        {PHONE_DISPLAY}
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <th>Timings</th>
                    <td>Monday to Friday, 6:00 AM – 7:00 PM</td>
                  </tr>
                  <tr>
                    <th>Payments</th>
                    <td>Cash, UPI, Cards &amp; Cheques</td>
                  </tr>
                  <tr>
                    <th>Directions</th>
                    <td>
                      <a
                        href={MAPS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'var(--saffron-dark)', fontWeight: 600, textDecoration: 'underline' }}
                      >
                        Open in Google Maps
                      </a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
