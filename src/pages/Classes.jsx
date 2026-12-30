import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CLASSES, CLASS_FILTERS, waUrl } from '../data/siteData';

const TAG_LABELS = {
  new: 'Beginners',
  pain: 'Back pain',
  strength: 'Strength',
  calm: 'Calm mind',
  weight: 'Weight loss',
  family: 'Family',
  home: 'At home',
};

export default function Classes() {
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    document.title = 'Daily Classes Directory | National Institute of Hatha Yoga, Jaipur';
  }, []);

  const visibleClasses =
    filter === 'all' ? CLASSES : CLASSES.filter((c) => c.tags.includes(filter));

  return (
    <>
      <section className="page-banner" aria-labelledby="classes-title">
        <div className="wrap">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Classes</span>
          </nav>
          <h1 id="classes-title">Daily Yoga Classes Directory</h1>
          <p>
            14 styles of practice taught at our Sodala yogshala (Mon–Fri, 6:00 AM – 7:00 PM) and
            through home sessions across Jaipur.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="sec-heading">
            <h2>Filter Classes by Goal</h2>
            <span className="class-count" role="status" style={{ marginBottom: 0 }}>
              Showing {visibleClasses.length} of {CLASSES.length} classes
            </span>
          </div>

          <div className="filter-row" role="group" aria-label="Filter classes by goal">
            {CLASS_FILTERS.map((chip) => {
              const active = filter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  className={`chip${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => setFilter(chip.id)}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '22%' }}>Class / Programme</th>
                  <th style={{ width: '20%' }}>Suitable For</th>
                  <th>Description</th>
                  <th style={{ width: '10%' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleClasses.map((item) => (
                  <tr key={item.name}>
                    <td>
                      <strong style={{ color: 'var(--navy)' }}>{item.name}</strong>
                    </td>
                    <td>
                      {item.tags.map((t) => (
                        <span key={t} className="tag-pill">
                          {TAG_LABELS[t] || t}
                        </span>
                      ))}
                    </td>
                    <td>{item.desc}</td>
                    <td>
                      <a
                        className="table-ask"
                        href={waUrl(item.wa)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Enquire
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section section-white" aria-labelledby="first-heading">
        <div className="wrap">
          <div className="sec-heading">
            <h2 id="first-heading">Guidelines for Your First Visit</h2>
            <a
              href={waUrl('Namaste, I am new to yoga. Is a trial class available?')}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ask About a Trial Class →
            </a>
          </div>
          <div className="guide-grid">
            <div className="guide-card">
              <h3>Before You Arrive</h3>
              <p>Eat light and wear comfortable clothing that allows full movement and stretching.</p>
            </div>
            <div className="guide-card">
              <h3>Inform the Teacher</h3>
              <p>Mention any injury, back pain, surgery, heart condition, or pregnancy beforehand.</p>
            </div>
            <div className="guide-card">
              <h3>Peak Hours</h3>
              <p>Wednesday evenings, Thursday mornings, and Friday evenings are generally busiest.</p>
            </div>
            <div className="guide-card">
              <h3>Fees &amp; Batches</h3>
              <p>Contact us on WhatsApp or phone for current fees, available slots, and trials.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
