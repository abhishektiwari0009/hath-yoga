import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { waUrl } from '../data/siteData';
import CertificateVerifyPanel from '../components/CertificateVerifyPanel';

function formatReadableDate(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
  if (!m) return isoDate || '—';
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00Z`);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export default function Portal() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const welcomeLinkedCount = location.state?.welcomeLinkedCount || 0;

  const [certs, setCerts] = useState([]);
  const [certsLoading, setCertsLoading] = useState(true);
  const [certsError, setCertsError] = useState('');

  const [enrollments, setEnrollments] = useState([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(true);
  const [enrollmentsError, setEnrollmentsError] = useState('');

  // Preview dialog state
  const [previewCert, setPreviewCert] = useState(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    document.title = 'My Certificates | National Institute of Hatha Yoga, Jaipur';
  }, []);

  const loadMyCertificates = useCallback(async () => {
    setCertsLoading(true);
    setCertsError('');
    try {
      const res = await fetch('/api/certificates', { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not load certificates.');
      setCerts(data.certificates || []);
    } catch (err) {
      setCertsError(err.message);
    } finally {
      setCertsLoading(false);
    }
  }, []);

  const loadMyEnrollments = useCallback(async () => {
    setEnrollmentsLoading(true);
    setEnrollmentsError('');
    try {
      const res = await fetch('/api/enrollments', { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not load enrolled courses.');
      setEnrollments(data.enrollments || []);
    } catch (err) {
      setEnrollmentsError(err.message);
    } finally {
      setEnrollmentsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && user.role !== 'admin') {
      loadMyCertificates();
      loadMyEnrollments();
    }
  }, [user, loadMyCertificates, loadMyEnrollments]);

  useEffect(() => {
    if (previewCert && dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, [previewCert]);

  if (loading) {
    return (
      <section className="section">
        <div className="wrap">
          <div className="panel">
            <div className="panel-body">Loading member portal...</div>
          </div>
        </div>
      </section>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: '/portal' }} />;
  }

  if (user.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  const closePreview = () => {
    dialogRef.current?.close();
    setPreviewCert(null);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <section className="page-banner" aria-labelledby="portal-title">
        <div className="wrap portal-banner-inner">
          <div>
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span>Member Portal</span>
            </nav>
            <h1 id="portal-title">Welcome, {user.fullName}</h1>
            <p>
              Member ID: <strong>{user.memberCode}</strong> · {user.email}
            </p>
          </div>
          <div className="portal-banner-actions">
            <button type="button" className="btn btn-outline-light" onClick={handleLogout}>
              Sign Out
            </button>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap portal-stack">
          {welcomeLinkedCount > 0 && (
            <div className="status-banner is-success" role="status">
              <strong>
                {welcomeLinkedCount} completed course{' '}
                {welcomeLinkedCount === 1 ? 'certificate was' : 'certificates were'} automatically
                linked to your new account.
              </strong>
            </div>
          )}

          {/* Member Summary Row */}
          <div className="portal-stats">
            <div className="portal-stat">
              <span>Enrolled Courses</span>
              <strong>{enrollments.length}</strong>
            </div>
            <div className="portal-stat">
              <span>Completed Certificates</span>
              <strong>{certs.length}</strong>
            </div>
            <div className="portal-stat">
              <span>Member ID</span>
              <strong>{user.memberCode}</strong>
            </div>
            <div className="portal-stat">
              <span>Account Role</span>
              <strong style={{ textTransform: 'capitalize' }}>{user.role}</strong>
            </div>
          </div>

          <div className="portal-grid">
            <div className="portal-main">
              <div className="panel">
                <div className="panel-head">
                  <h2>My Enrolled Courses</h2>
                  <button
                    type="button"
                    className="btn-link-light"
                    onClick={loadMyEnrollments}
                    disabled={enrollmentsLoading}
                  >
                    Refresh
                  </button>
                </div>

                {enrollmentsError && (
                  <div className="panel-body">
                    <p className="form-err" role="alert">
                      {enrollmentsError}
                    </p>
                  </div>
                )}

                {!enrollmentsError && enrollmentsLoading && (
                  <div className="panel-body">Loading your enrolled courses...</div>
                )}

                {!enrollmentsError && !enrollmentsLoading && enrollments.length === 0 && (
                  <div className="panel-body empty-state">
                    <h3>No course enrolments recorded yet</h3>
                    <p>
                      Once you join a course or batch at the yogshala, the institute will update
                      your enrolment against <strong>{user.email}</strong> and it will appear here.
                    </p>
                    <div className="hero-actions">
                      <Link className="btn btn-navy btn-sm" to="/courses">
                        Explore Courses
                      </Link>
                      <a
                        className="btn btn-outline btn-sm"
                        href={waUrl(
                          `Namaste, I am registered on the NIHY portal (${user.email}, Member ID ${user.memberCode}) and would like to confirm my course enrolment.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Enquire on WhatsApp
                      </a>
                    </div>
                  </div>
                )}

                {!enrollmentsError && !enrollmentsLoading && enrollments.length > 0 && (
                  <div className="data-table-wrap" style={{ border: 0 }}>
                    <table className="data-table cert-table">
                      <thead>
                        <tr>
                          <th>Course</th>
                          <th>Batch / Timing</th>
                          <th>Enrolled On</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {enrollments.map((en) => (
                          <tr key={en.id}>
                            <td>
                              <strong className="cert-course">{en.courseTitle}</strong>
                              {(en.courseCode || en.notes) && (
                                <span className="cert-sub">
                                  {[en.courseCode, en.notes].filter(Boolean).join(' · ')}
                                </span>
                              )}
                            </td>
                            <td>{en.batch || '—'}</td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              {formatReadableDate(en.enrolledDate)}
                            </td>
                            <td>
                              <span
                                className={`tag-pill${
                                  en.status === 'Active' || en.status === 'Completed'
                                    ? ' is-linked'
                                    : ''
                                }`}
                              >
                                {en.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="panel">
                <div className="panel-head">
                  <h2>My Course Certificates</h2>
                  <button
                    type="button"
                    className="btn-link-light"
                    onClick={loadMyCertificates}
                    disabled={certsLoading}
                  >
                    Refresh
                  </button>
                </div>

                {certsError && (
                  <div className="panel-body">
                    <p className="form-err" role="alert">
                      {certsError}
                    </p>
                  </div>
                )}

                {!certsError && certsLoading && (
                  <div className="panel-body">Loading certificates from database...</div>
                )}

                {!certsError && !certsLoading && certs.length === 0 && (
                  <div className="panel-body empty-state">
                    <h3>No completed course certificates linked yet</h3>
                    <p>
                      Certificates appear here automatically once the institute uploads your
                      completed course against <strong>{user.email}</strong>.
                    </p>
                    <div className="hero-actions">
                      <Link className="btn btn-navy btn-sm" to="/courses">
                        Browse Courses
                      </Link>
                      <a
                        className="btn btn-outline btn-sm"
                        href={waUrl(
                          `Namaste, I registered on the NIHY portal (${user.email}, Member ID ${user.memberCode}). Please link my completed course certificate.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Request Certificate Linking
                      </a>
                    </div>
                  </div>
                )}

                {!certsError && !certsLoading && certs.length > 0 && (
                  <div className="data-table-wrap" style={{ border: 0 }}>
                    <table className="data-table cert-table">
                      <thead>
                        <tr>
                          <th>Certificate No.</th>
                          <th>Course &amp; Standing</th>
                          <th>Completed</th>
                          <th>File Type</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {certs.map((cert) => (
                          <tr key={cert.id}>
                            <td>
                              <strong className="cert-no">{cert.certificateNumber}</strong>
                              <span className="cert-sub">{cert.duration}</span>
                            </td>
                            <td>
                              <strong className="cert-course">{cert.courseTitle}</strong>
                              <span className="cert-sub">
                                {cert.grade} · {cert.instructor}
                              </span>
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              {formatReadableDate(cert.completionDate)}
                            </td>
                            <td>
                              <span className="tag-pill">
                                {cert.hasUploadedFile
                                  ? cert.fileMime === 'application/pdf'
                                    ? 'Uploaded PDF'
                                    : 'Uploaded Image'
                                  : 'Official PDF'}
                              </span>
                            </td>
                            <td>
                              <div className="cert-actions">
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => setPreviewCert(cert)}
                                >
                                  Preview
                                </button>
                                <a
                                  className="btn btn-saffron btn-sm"
                                  href={`/api/certificates/${cert.id}/download`}
                                >
                                  Download
                                </a>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <aside className="portal-side">
              <CertificateVerifyPanel />

              <div className="panel">
                <div className="panel-head">
                  <h3>Account Support</h3>
                </div>
                <div className="panel-body">
                  <p className="auth-helper">
                    Spotted a spelling mismatch in your name or missing a completed course? Send a
                    quick note to the Sodala office with your Member ID.
                  </p>
                  <a
                    className="btn btn-outline btn-sm"
                    href={waUrl(
                      `Namaste, I need assistance with my NIHY certificate portal account (${user.email}, ${user.memberCode}).`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp Yogshala Office
                  </a>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Preview Dialog */}
      <dialog ref={dialogRef} className="cert-dialog" onCancel={closePreview}>
        {previewCert && (
          <>
            <div className="cert-dialog-head">
              <div>
                <strong>{previewCert.certificateNumber}</strong>
                <span>{previewCert.courseTitle}</span>
              </div>
              <button type="button" className="btn btn-outline btn-sm" onClick={closePreview}>
                Close
              </button>
            </div>
            <div className="cert-dialog-body">
              {previewCert.hasUploadedFile && previewCert.fileMime?.startsWith('image/') ? (
                <img
                  src={`/api/certificates/${previewCert.id}/preview`}
                  alt={`Certificate ${previewCert.certificateNumber}`}
                />
              ) : (
                <iframe
                  title={`Certificate preview ${previewCert.certificateNumber}`}
                  src={`/api/certificates/${previewCert.id}/preview`}
                />
              )}
            </div>
            <div className="cert-dialog-foot">
              <a
                className="btn btn-saffron"
                href={`/api/certificates/${previewCert.id}/download`}
              >
                Download Official File
              </a>
              <a
                className="btn btn-outline"
                href={`/api/certificates/${previewCert.id}/preview`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in New Tab
              </a>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
