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

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export default function Portal() {
  const { user, loading, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const welcomeLinkedCount = location.state?.welcomeLinkedCount || 0;

  const [tab, setTab] = useState('mine'); // 'mine' | 'admin'
  const [certs, setCerts] = useState([]);
  const [certsLoading, setCertsLoading] = useState(true);
  const [certsError, setCertsError] = useState('');

  const [adminCerts, setAdminCerts] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminNotice, setAdminNotice] = useState('');

  // Preview dialog state
  const [previewCert, setPreviewCert] = useState(null);
  const dialogRef = useRef(null);

  // Admin issue form state
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [courseTitle, setCourseTitle] = useState('200 Hours Hatha Yoga Teacher Training Course (TTC)');
  const [courseCode, setCourseCode] = useState('TTC');
  const [duration, setDuration] = useState('200 Hours');
  const [completionDate, setCompletionDate] = useState(new Date().toISOString().slice(0, 10));
  const [grade, setGrade] = useState('Grade A (Distinction)');
  const [certificateNumber, setCertificateNumber] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [issuing, setIssuing] = useState(false);
  const fileInputRef = useRef(null);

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

  const loadAdminCertificates = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setAdminLoading(true);
    setAdminError('');
    try {
      const res = await fetch('/api/admin/certificates', { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not load registry records.');
      setAdminCerts(data.certificates || []);
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setAdminLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadMyCertificates();
      if (user.role === 'admin') {
        loadAdminCertificates();
      }
    }
  }, [user, loadMyCertificates, loadAdminCertificates]);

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

  const closePreview = () => {
    dialogRef.current?.close();
    setPreviewCert(null);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handleIssueCertificate = async (e) => {
    e.preventDefault();
    setAdminError('');
    setAdminNotice('');

    if (!recipientName.trim() || !recipientEmail.trim() || !courseTitle.trim()) {
      setAdminError('Recipient name, email, and course title are required.');
      return;
    }

    setIssuing(true);
    try {
      let fileDataBase64 = null;
      let fileName = null;
      if (uploadFile) {
        if (uploadFile.size > 5 * 1024 * 1024) {
          throw new Error('Uploaded certificate file must be 5 MB or smaller.');
        }
        fileDataBase64 = await readFileAsBase64(uploadFile);
        fileName = uploadFile.name;
      }

      const res = await fetch('/api/admin/certificates', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientName: recipientName.trim(),
          recipientEmail: recipientEmail.trim(),
          courseTitle: courseTitle.trim(),
          courseCode: courseCode.trim() || 'CERT',
          duration: duration.trim() || '3 Months',
          completionDate,
          grade: grade.trim() || 'Completed',
          certificateNumber: certificateNumber.trim() || undefined,
          fileName,
          fileDataBase64,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not issue certificate.');

      setAdminNotice(
        `Certificate ${data.certificate.certificateNumber} saved to database for ${data.certificate.recipientName}.`,
      );
      setRecipientName('');
      setRecipientEmail('');
      setCertificateNumber('');
      setUploadFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await Promise.all([loadAdminCertificates(), loadMyCertificates(), refreshUser()]);
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setIssuing(false);
    }
  };

  const handleDeleteCert = async (certId, certNo) => {
    if (!window.confirm(`Remove certificate ${certNo} from the database?`)) return;
    setAdminError('');
    setAdminNotice('');
    try {
      const res = await fetch(`/api/admin/certificates/${certId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not delete certificate.');
      setAdminNotice(`Removed certificate ${certNo}.`);
      await Promise.all([loadAdminCertificates(), loadMyCertificates(), refreshUser()]);
    } catch (err) {
      setAdminError(err.message);
    }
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
              {user.role === 'admin' ? ' · Administrator' : ''}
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
              <span>Completed Courses</span>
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
            <div className="portal-stat">
              <span>Registry Source</span>
              <strong>SQLite DB</strong>
            </div>
          </div>

          {user.role === 'admin' && (
            <div className="portal-tabs" role="tablist" aria-label="Portal sections">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'mine'}
                className={`chip${tab === 'mine' ? ' is-active' : ''}`}
                onClick={() => setTab('mine')}
              >
                My Certificates ({certs.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'admin'}
                className={`chip${tab === 'admin' ? ' is-active' : ''}`}
                onClick={() => setTab('admin')}
              >
                Manage &amp; Issue Certificates ({adminCerts.length})
              </button>
            </div>
          )}

          {/* My Certificates View */}
          {(tab === 'mine' || user.role !== 'admin') && (
            <div className="portal-grid">
              <div className="portal-main">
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
                        Certificates appear here automatically once the institute records your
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
          )}

          {/* Admin Registry View */}
          {user.role === 'admin' && tab === 'admin' && (
            <div className="admin-grid">
              <div className="panel">
                <div className="panel-head">
                  <h2>Issue or Upload Certificate</h2>
                </div>
                <div className="panel-body">
                  <form className="auth-form" onSubmit={handleIssueCertificate}>
                    <div className="field">
                      <label htmlFor="adm-name">Member Full Name *</label>
                      <input
                        id="adm-name"
                        type="text"
                        placeholder="e.g. Priya Verma"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="adm-email">Member Email Address *</label>
                      <input
                        id="adm-email"
                        type="email"
                        placeholder="priya@example.com"
                        value={recipientEmail}
                        onChange={(e) => setRecipientEmail(e.target.value)}
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="adm-course">Course Title *</label>
                      <input
                        id="adm-course"
                        type="text"
                        value={courseTitle}
                        onChange={(e) => setCourseTitle(e.target.value)}
                        required
                      />
                    </div>

                    <div className="auth-row-2">
                      <div className="field">
                        <label htmlFor="adm-date">Completion Date *</label>
                        <input
                          id="adm-date"
                          type="date"
                          value={completionDate}
                          onChange={(e) => setCompletionDate(e.target.value)}
                          required
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="adm-code">Course Code</label>
                        <input
                          id="adm-code"
                          type="text"
                          placeholder="TTC"
                          value={courseCode}
                          onChange={(e) => setCourseCode(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="auth-row-2">
                      <div className="field">
                        <label htmlFor="adm-duration">Duration</label>
                        <input
                          id="adm-duration"
                          type="text"
                          value={duration}
                          onChange={(e) => setDuration(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="adm-grade">Grade / Standing</label>
                        <input
                          id="adm-grade"
                          type="text"
                          value={grade}
                          onChange={(e) => setGrade(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="adm-certno">Certificate Number (Optional)</label>
                      <input
                        id="adm-certno"
                        type="text"
                        placeholder="Leave blank to auto-generate"
                        value={certificateNumber}
                        onChange={(e) => setCertificateNumber(e.target.value)}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="adm-file">
                        Upload Signed Certificate File (Optional PDF, PNG, or JPEG)
                      </label>
                      <input
                        ref={fileInputRef}
                        id="adm-file"
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                        aria-describedby="adm-file-help"
                        onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                      />
                      <span id="adm-file-help" className="field-hint">
                        Max 5 MB. If omitted, the server automatically generates an official PDF
                        certificate from these fields.
                      </span>
                    </div>

                    {adminError && (
                      <p className="form-err" role="alert">
                        {adminError}
                      </p>
                    )}
                    {adminNotice && (
                      <p className="form-ok" role="status">
                        {adminNotice}
                      </p>
                    )}

                    <button type="submit" className="btn btn-saffron" disabled={issuing}>
                      {issuing ? 'Saving to Database...' : 'Save Certificate to Database'}
                    </button>
                  </form>
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <h2>All Certificates in Database</h2>
                  <button
                    type="button"
                    className="btn-link-light"
                    onClick={loadAdminCertificates}
                    disabled={adminLoading}
                  >
                    Refresh
                  </button>
                </div>
                {adminLoading ? (
                  <div className="panel-body">Loading database records...</div>
                ) : (
                  <div className="data-table-wrap" style={{ border: 0 }}>
                    <table className="data-table cert-table">
                      <thead>
                        <tr>
                          <th>Certificate No.</th>
                          <th>Recipient</th>
                          <th>Course</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminCerts.map((cert) => (
                          <tr key={cert.id}>
                            <td>
                              <strong className="cert-no">{cert.certificateNumber}</strong>
                              <span className="cert-sub">
                                {formatReadableDate(cert.completionDate)}
                              </span>
                            </td>
                            <td>
                              <strong>{cert.recipientName}</strong>
                              <span className="cert-sub">{cert.recipientEmail}</span>
                            </td>
                            <td>
                              <span className="cert-course">{cert.courseTitle}</span>
                              <span className="cert-sub">
                                {cert.hasUploadedFile ? cert.fileName || 'Uploaded File' : 'Auto PDF'}
                              </span>
                            </td>
                            <td>
                              <span className={`tag-pill${cert.userId ? ' is-linked' : ''}`}>
                                {cert.userId ? 'Member Linked' : 'Awaiting Sign Up'}
                              </span>
                            </td>
                            <td>
                              <div className="cert-actions">
                                <a
                                  className="btn btn-outline btn-sm"
                                  href={`/api/certificates/${cert.id}/download`}
                                >
                                  PDF
                                </a>
                                <button
                                  type="button"
                                  className="btn btn-danger-outline btn-sm"
                                  onClick={() => handleDeleteCert(cert.id, cert.certificateNumber)}
                                >
                                  Delete
                                </button>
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
          )}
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
