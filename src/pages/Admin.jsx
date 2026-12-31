import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CLASSES } from '../data/siteData';

const COURSE_OPTIONS = [
  { title: '200 Hours Hatha Yoga Teacher Training Course (TTC)', code: 'TTC-200' },
  { title: '3 Months Foundation Certification in Hatha Yoga', code: 'CRT-3M' },
  ...CLASSES.map((c) => ({
    title: c.name,
    code: c.name
      .replace(/[^a-zA-Z0-9 ]/g, '')
      .split(/\s+/)
      .map((w) => w.slice(0, 3).toUpperCase())
      .join('')
      .slice(0, 8),
  })),
];

function formatReadableDate(isoDate) {
  if (!isoDate) return '—';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate));
  if (m) {
    const d = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00Z`);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return String(isoDate);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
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

export default function Admin() {
  const { user, loading, login, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  // Admin login state (shown when unauthenticated)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Admin workspace state
  const [tab, setTab] = useState('users'); // 'users' | 'enrollments' | 'upload' | 'certs'
  const [adminCerts, setAdminCerts] = useState([]);
  const [certsLoading, setCertsLoading] = useState(false);
  const [certSearch, setCertSearch] = useState('');

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');

  const [enrollments, setEnrollments] = useState([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);
  const [enrollmentSearch, setEnrollmentSearch] = useState('');

  // Enrollment form state
  const [enMemberEmail, setEnMemberEmail] = useState('');
  const [enCoursePreset, setEnCoursePreset] = useState(COURSE_OPTIONS[0].title);
  const [enCustomCourse, setEnCustomCourse] = useState('');
  const [enCourseCode, setEnCourseCode] = useState(COURSE_OPTIONS[0].code);
  const [enBatch, setEnBatch] = useState('');
  const [enDate, setEnDate] = useState(new Date().toISOString().slice(0, 10));
  const [enStatus, setEnStatus] = useState('Active');
  const [enNotes, setEnNotes] = useState('');
  const [enSaving, setEnSaving] = useState(false);

  const [adminError, setAdminError] = useState('');
  const [adminNotice, setAdminNotice] = useState('');

  // Preview dialog
  const [previewCert, setPreviewCert] = useState(null);
  const dialogRef = useRef(null);

  // Upload certificate form state
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [courseTitle, setCourseTitle] = useState(
    '200 Hours Hatha Yoga Teacher Training Course (TTC)',
  );
  const [courseCode, setCourseCode] = useState('TTC');
  const [duration, setDuration] = useState('200 Hours');
  const [completionDate, setCompletionDate] = useState(new Date().toISOString().slice(0, 10));
  const [grade, setGrade] = useState('Grade A (Distinction)');
  const [instructor, setInstructor] = useState('Yoga Acharya Prabhakar Shrivastava');
  const [certificateNumber, setCertificateNumber] = useState('');
  const [uploadFile, setUploadFile] = useState(null);
  const [issuing, setIssuing] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    document.title = 'Admin Portal | National Institute of Hatha Yoga, Jaipur';
  }, []);

  const loadAdminCertificates = useCallback(async (query = '') => {
    setCertsLoading(true);
    try {
      const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
      const res = await fetch(`/api/admin/certificates${qs}`, { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not load certificates.');
      setAdminCerts(data.certificates || []);
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setCertsLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async (query = '') => {
    setUsersLoading(true);
    try {
      const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
      const res = await fetch(`/api/admin/users${qs}`, { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not load registered members.');
      setUsers(data.users || []);
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const loadEnrollments = useCallback(async (query = '') => {
    setEnrollmentsLoading(true);
    try {
      const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
      const res = await fetch(`/api/admin/enrollments${qs}`, { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not load course enrolments.');
      setEnrollments(data.enrollments || []);
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setEnrollmentsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && user.role === 'admin') {
      loadAdminCertificates();
      loadUsers();
      loadEnrollments();
    }
  }, [user, loadAdminCertificates, loadUsers, loadEnrollments]);

  useEffect(() => {
    if (previewCert && dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  }, [previewCert]);

  const closePreview = () => {
    dialogRef.current?.close();
    setPreviewCert(null);
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    const trimmedEmail = loginEmail.trim();
    if (!trimmedEmail || !loginPassword) {
      setLoginError('Please enter both your admin email and password.');
      return;
    }

    setLoginSubmitting(true);
    setLoginError('');
    try {
      const data = await login({ email: trimmedEmail, password: loginPassword });
      if (data.user?.role !== 'admin') {
        setLoginError('This account does not have administrator privileges.');
      }
      setLoginPassword('');
    } catch (err) {
      setLoginError(err.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const handlePrefillMember = (member) => {
    setRecipientName(member.fullName);
    setRecipientEmail(member.email);
    setAdminNotice('');
    setAdminError('');
    setTab('upload');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrefillEnroll = (member) => {
    setEnMemberEmail(member.email);
    setAdminNotice('');
    setAdminError('');
    setTab('enrollments');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCoursePresetChange = (value) => {
    setEnCoursePreset(value);
    const found = COURSE_OPTIONS.find((c) => c.title === value);
    if (found) setEnCourseCode(found.code);
    else if (value === '__custom__') setEnCourseCode('');
  };

  const handleAddEnrollment = async (e) => {
    e.preventDefault();
    setAdminError('');
    setAdminNotice('');

    const finalTitle =
      enCoursePreset === '__custom__' ? enCustomCourse.trim() : enCoursePreset.trim();
    if (!enMemberEmail.trim() || !finalTitle) {
      setAdminError('Registered member email and course title are required.');
      return;
    }

    setEnSaving(true);
    try {
      const res = await fetch('/api/admin/enrollments', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberEmail: enMemberEmail.trim(),
          courseTitle: finalTitle,
          courseCode: enCourseCode.trim(),
          batch: enBatch.trim(),
          enrolledDate: enDate,
          status: enStatus,
          notes: enNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not save enrolment.');

      setAdminNotice(
        `Enrolled ${data.enrollment.memberName} (${data.enrollment.memberEmail}) in "${data.enrollment.courseTitle}". It is now visible in their member portal.`,
      );
      setEnMemberEmail('');
      setEnCustomCourse('');
      setEnBatch('');
      setEnNotes('');
      await Promise.all([loadEnrollments(enrollmentSearch), loadUsers(userSearch)]);
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setEnSaving(false);
    }
  };

  const handleUpdateEnrollmentStatus = async (enrollmentId, newStatus) => {
    setAdminError('');
    setAdminNotice('');
    try {
      const res = await fetch(`/api/admin/enrollments/${enrollmentId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not update enrolment status.');
      setAdminNotice(
        `Updated "${data.enrollment.courseTitle}" status for ${data.enrollment.memberName} to ${data.enrollment.status}.`,
      );
      await Promise.all([loadEnrollments(enrollmentSearch), loadUsers(userSearch)]);
    } catch (err) {
      setAdminError(err.message);
    }
  };

  const handleDeleteEnrollment = async (en) => {
    if (
      !window.confirm(
        `Remove "${en.courseTitle}" enrolment for ${en.memberName} (${en.memberEmail})?`,
      )
    ) {
      return;
    }
    setAdminError('');
    setAdminNotice('');
    try {
      const res = await fetch(`/api/admin/enrollments/${en.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not remove enrolment.');
      setAdminNotice(`Removed enrolment "${en.courseTitle}" for ${en.memberName}.`);
      await Promise.all([loadEnrollments(enrollmentSearch), loadUsers(userSearch)]);
    } catch (err) {
      setAdminError(err.message);
    }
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
          instructor: instructor.trim() || 'Yoga Acharya Prabhakar Shrivastava',
          certificateNumber: certificateNumber.trim() || undefined,
          fileName,
          fileDataBase64,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not upload certificate.');

      setAdminNotice(
        `Saved certificate ${data.certificate.certificateNumber} for ${data.certificate.recipientName} (${data.certificate.recipientEmail}). It is now visible in their member portal.`,
      );
      setRecipientName('');
      setRecipientEmail('');
      setCertificateNumber('');
      setUploadFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await Promise.all([
        loadAdminCertificates(certSearch),
        loadUsers(userSearch),
        refreshUser(),
      ]);
    } catch (err) {
      setAdminError(err.message);
    } finally {
      setIssuing(false);
    }
  };

  const handleDeleteCert = async (certId, certNo) => {
    if (!window.confirm(`Permanently delete certificate ${certNo} from MongoDB?`)) return;
    setAdminError('');
    setAdminNotice('');
    try {
      const res = await fetch(`/api/admin/certificates/${certId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not delete certificate.');
      setAdminNotice(`Deleted certificate ${certNo}.`);
      await Promise.all([
        loadAdminCertificates(certSearch),
        loadUsers(userSearch),
        refreshUser(),
      ]);
    } catch (err) {
      setAdminError(err.message);
    }
  };

  const handleDeleteMember = async (member) => {
    if (
      !window.confirm(
        `Remove member ${member.fullName} (${member.email})? Their account will be deleted and any issued certificates will remain saved as unlinked.`,
      )
    ) {
      return;
    }
    setAdminError('');
    setAdminNotice('');
    try {
      const res = await fetch(`/api/admin/users/${member.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not remove member.');
      setAdminNotice(`Removed member ${member.fullName} (${member.email}).`);
      await Promise.all([
        loadUsers(userSearch),
        loadEnrollments(enrollmentSearch),
        loadAdminCertificates(certSearch),
      ]);
    } catch (err) {
      setAdminError(err.message);
    }
  };

  if (loading) {
    return (
      <section className="section">
        <div className="wrap">
          <div className="panel">
            <div className="panel-body">Loading admin portal...</div>
          </div>
        </div>
      </section>
    );
  }

  // Unauthenticated view: dedicated Admin Sign In
  if (!user) {
    return (
      <>
        <section className="page-banner" aria-labelledby="admin-login-title">
          <div className="wrap">
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span>Admin Portal</span>
            </nav>
            <h1 id="admin-login-title">Administrator Sign In</h1>
            <p>
              Sign in with your institute administrator account to upload certificates and manage
              registered members.
            </p>
          </div>
        </section>

        <section className="section">
          <div className="wrap auth-grid">
            <div className="panel">
              <div className="panel-head">
                <h2>Admin Login</h2>
                <Link to="/login">Login</Link>
              </div>
              <div className="panel-body">
                <form className="auth-form" onSubmit={handleAdminLogin} noValidate>
                  <div className="field">
                    <label htmlFor="admin-login-email">Administrator Email</label>
                    <input
                      id="admin-login-email"
                      type="email"
                      autoComplete="email"
                      placeholder="Enter admin email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="admin-login-pw">Password</label>
                    <div className="pw-wrap">
                      <input
                        id="admin-login-pw"
                        type={showLoginPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className="pw-toggle"
                        aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showLoginPassword}
                        onClick={() => setShowLoginPassword((v) => !v)}
                      >
                        {showLoginPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                  </div>
                  {loginError && (
                    <p className="form-err" role="alert">
                      {loginError}
                    </p>
                  )}
                  <div className="auth-actions">
                    <button type="submit" className="btn btn-saffron" disabled={loginSubmitting}>
                      {loginSubmitting ? 'Signing In...' : 'Sign In to Admin Panel'}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            <aside className="auth-side">
              <div className="panel">
                <div className="panel-head">
                  <h3>Admin Capabilities</h3>
                </div>
                <div className="panel-body">
                  <ul className="check-list">
                    <li>Upload signed PDF, PNG, or JPEG certificates for any student email</li>
                    <li>Auto-generate official NIHY certificates when no file is attached</li>
                    <li>View all registered members and link certificates automatically</li>
                    <li>Preview, download, search, or remove certificate records</li>
                  </ul>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </>
    );
  }

  // Logged in, but not an admin
  if (user.role !== 'admin') {
    return (
      <>
        <section className="page-banner" aria-labelledby="admin-denied-title">
          <div className="wrap">
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span>Admin Portal</span>
            </nav>
            <h1 id="admin-denied-title">Admin Access Required</h1>
            <p>
              You are signed in as <strong>{user.email}</strong> (member account).
            </p>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <div className="panel">
              <div className="panel-body empty-state">
                <h3>This page is restricted to institute administrators</h3>
                <p>
                  To view and download your own certificates, open your Member Portal. To access the
                  Admin Panel, sign out and log in with an administrator account.
                </p>
                <div className="hero-actions">
                  <Link className="btn btn-saffron" to="/portal">
                    Go to My Certificates
                  </Link>
                  <button type="button" className="btn btn-outline" onClick={handleLogout}>
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  const uploadedFileCount = adminCerts.filter((c) => c.hasUploadedFile).length;

  return (
    <>
      <section className="page-banner" aria-labelledby="admin-title">
        <div className="wrap portal-banner-inner">
          <div>
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span>Admin Portal</span>
            </nav>
            <h1 id="admin-title">Member Management</h1>
            <p>
              Signed in as <strong>{user.fullName}</strong> ({user.email}) · Manage registered
              members, course enrolments, and certificates.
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
          <div className="portal-stats">
            <div className="portal-stat">
              <span>Registered Members</span>
              <strong>{users.length}</strong>
            </div>
            <div className="portal-stat">
              <span>Course Enrolments</span>
              <strong>{enrollments.length}</strong>
            </div>
            <div className="portal-stat">
              <span>Member Certificates</span>
              <strong>{adminCerts.length}</strong>
            </div>
            <div className="portal-stat">
              <span>Uploaded Files</span>
              <strong>{uploadedFileCount}</strong>
            </div>
          </div>

          <div className="portal-tabs" role="tablist" aria-label="Admin sections">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'users'}
              className={`chip${tab === 'users' ? ' is-active' : ''}`}
              onClick={() => setTab('users')}
            >
              Registered Members ({users.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'enrollments'}
              className={`chip${tab === 'enrollments' ? ' is-active' : ''}`}
              onClick={() => setTab('enrollments')}
            >
              Course Enrolments ({enrollments.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'upload'}
              className={`chip${tab === 'upload' ? ' is-active' : ''}`}
              onClick={() => setTab('upload')}
            >
              Upload Member Certificate
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'certs'}
              className={`chip${tab === 'certs' ? ' is-active' : ''}`}
              onClick={() => setTab('certs')}
            >
              Member Certificates ({adminCerts.length})
            </button>
          </div>

          {adminError && (
            <div className="status-banner is-error" role="alert">
              <strong>{adminError}</strong>
            </div>
          )}
          {adminNotice && (
            <div className="status-banner is-success" role="status">
              <strong>{adminNotice}</strong>
            </div>
          )}

          {/* Upload Tab */}
          {tab === 'upload' && (
            <div className="admin-grid">
              <div className="panel">
                <div className="panel-head">
                  <h2>Upload / Issue Certificate</h2>
                </div>
                <div className="panel-body">
                  <form className="auth-form" onSubmit={handleIssueCertificate}>
                    <div className="field">
                      <label htmlFor="adm-name">Student Full Name *</label>
                      <input
                        id="adm-name"
                        type="text"
                        placeholder="Enter full name"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="adm-email">Registered Member Email *</label>
                      <input
                        id="adm-email"
                        type="email"
                        list="registered-member-emails"
                        placeholder="Enter registered email"
                        aria-describedby="adm-email-help"
                        value={recipientEmail}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRecipientEmail(val);
                          const match = users.find(
                            (m) => m.email.toLowerCase() === val.trim().toLowerCase(),
                          );
                          if (match && !recipientName.trim()) {
                            setRecipientName(match.fullName);
                          }
                        }}
                        required
                      />
                      <datalist id="registered-member-emails">
                        {users.map((m) => (
                          <option key={m.id} value={m.email}>
                            {m.fullName} ({m.memberCode})
                          </option>
                        ))}
                      </datalist>
                      {(() => {
                        const trimmed = recipientEmail.trim().toLowerCase();
                        const matchedMember = trimmed
                          ? users.find((m) => m.email.toLowerCase() === trimmed)
                          : null;
                        if (matchedMember) {
                          return (
                            <span
                              id="adm-email-help"
                              className="field-hint"
                              style={{ color: 'var(--green)', fontWeight: 600 }}
                            >
                              Registered member verified: {matchedMember.fullName} (
                              {matchedMember.memberCode})
                            </span>
                          );
                        }
                        return (
                          <span id="adm-email-help" className="field-hint">
                            Only emails of registered members in MongoDB are accepted (verified on
                            upload).
                          </span>
                        );
                      })()}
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

                    <div className="auth-row-2">
                      <div className="field">
                        <label htmlFor="adm-instructor">Instructor / Signatory</label>
                        <input
                          id="adm-instructor"
                          type="text"
                          value={instructor}
                          onChange={(e) => setInstructor(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="adm-certno">Certificate Number (Optional)</label>
                        <input
                          id="adm-certno"
                          type="text"
                          placeholder="Auto-generated if blank"
                          value={certificateNumber}
                          onChange={(e) => setCertificateNumber(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="adm-file">
                        Upload Certificate File (PDF, PNG, or JPEG — Optional)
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
                        Max 5 MB. Stored directly in MongoDB. If left empty, an official PDF
                        certificate is generated automatically from the details above.
                      </span>
                    </div>

                    <button type="submit" className="btn btn-saffron" disabled={issuing}>
                      {issuing ? 'Uploading to MongoDB...' : 'Upload & Save Certificate'}
                    </button>
                  </form>
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <h2>Recent Certificates</h2>
                  <button
                    type="button"
                    className="btn-link-light"
                    onClick={() => loadAdminCertificates(certSearch)}
                    disabled={certsLoading}
                  >
                    Refresh
                  </button>
                </div>
                {certsLoading ? (
                  <div className="panel-body">Loading certificates...</div>
                ) : adminCerts.length === 0 ? (
                  <div className="panel-body empty-state">
                    <h3>No certificates issued yet</h3>
                    <p>
                      Use the form on the left to upload your first student certificate into
                      MongoDB.
                    </p>
                  </div>
                ) : (
                  <div className="data-table-wrap" style={{ border: 0 }}>
                    <table className="data-table cert-table">
                      <thead>
                        <tr>
                          <th>Certificate</th>
                          <th>Student</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminCerts.slice(0, 8).map((cert) => (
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
                              <span className={`tag-pill${cert.userId ? ' is-linked' : ''}`}>
                                {cert.userId ? 'Linked' : 'Awaiting Sign Up'}
                              </span>
                            </td>
                            <td>
                              <div className="cert-actions">
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  onClick={() => setPreviewCert(cert)}
                                >
                                  View
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-danger-outline btn-sm"
                                  onClick={() =>
                                    handleDeleteCert(cert.id, cert.certificateNumber)
                                  }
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

          {/* All Certificates Tab */}
          {tab === 'certs' && (
            <div className="panel">
              <div className="panel-head">
                <h2>All Certificates in MongoDB</h2>
                <button
                  type="button"
                  className="btn-link-light"
                  onClick={() => loadAdminCertificates(certSearch)}
                  disabled={certsLoading}
                >
                  Refresh
                </button>
              </div>
              <div className="panel-body admin-toolbar">
                <form
                  className="verify-input-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadAdminCertificates(certSearch);
                  }}
                >
                  <input
                    type="search"
                    placeholder="Search by certificate number, student name, email, or course"
                    value={certSearch}
                    onChange={(e) => setCertSearch(e.target.value)}
                  />
                  <button type="submit" className="btn btn-navy btn-sm">
                    Search
                  </button>
                  {certSearch && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setCertSearch('');
                        loadAdminCertificates('');
                      }}
                    >
                      Clear
                    </button>
                  )}
                </form>
              </div>
              {certsLoading ? (
                <div className="panel-body">Loading certificates...</div>
              ) : adminCerts.length === 0 ? (
                <div className="panel-body empty-state">
                  <h3>No certificates found</h3>
                  <p>
                    {certSearch
                      ? 'No records match your search query.'
                      : 'Upload a certificate from the Upload Member Certificate tab to get started.'}
                  </p>
                </div>
              ) : (
                <div className="data-table-wrap" style={{ border: 0 }}>
                  <table className="data-table cert-table">
                    <thead>
                      <tr>
                        <th>Certificate No.</th>
                        <th>Student</th>
                        <th>Course</th>
                        <th>File</th>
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
                              {cert.duration} · {cert.grade}
                            </span>
                          </td>
                          <td>
                            <span className="tag-pill">
                              {cert.hasUploadedFile
                                ? cert.fileMime === 'application/pdf'
                                  ? 'Uploaded PDF'
                                  : 'Uploaded Image'
                                : 'Auto PDF'}
                            </span>
                          </td>
                          <td>
                            <span className={`tag-pill${cert.userId ? ' is-linked' : ''}`}>
                              {cert.userId ? 'Member Linked' : 'Awaiting Sign Up'}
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
                              <button
                                type="button"
                                className="btn btn-danger-outline btn-sm"
                                onClick={() =>
                                  handleDeleteCert(cert.id, cert.certificateNumber)
                                }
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
          )}

          {/* Registered Members Tab */}
          {tab === 'users' && (
            <div className="panel">
              <div className="panel-head">
                <h2>Registered Members</h2>
                <button
                  type="button"
                  className="btn-link-light"
                  onClick={() => loadUsers(userSearch)}
                  disabled={usersLoading}
                >
                  Refresh
                </button>
              </div>
              <div className="panel-body admin-toolbar">
                <form
                  className="verify-input-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadUsers(userSearch);
                  }}
                >
                  <input
                    type="search"
                    placeholder="Search by member name, email, or member ID"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                  <button type="submit" className="btn btn-navy btn-sm">
                    Search
                  </button>
                  {userSearch && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setUserSearch('');
                        loadUsers('');
                      }}
                    >
                      Clear
                    </button>
                  )}
                </form>
              </div>
              {usersLoading ? (
                <div className="panel-body">Loading members...</div>
              ) : users.length === 0 ? (
                <div className="panel-body empty-state">
                  <h3>No registered members found</h3>
                  <p>
                    {userSearch
                      ? 'No members match your search query.'
                      : 'Registered students will appear here once they sign up.'}
                  </p>
                </div>
              ) : (
                <div className="data-table-wrap" style={{ border: 0 }}>
                  <table className="data-table cert-table">
                    <thead>
                      <tr>
                        <th>Member ID</th>
                        <th>Name &amp; Email</th>
                        <th>Phone</th>
                        <th>Enrolled Courses</th>
                        <th>Certificates</th>
                        <th>Joined</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((member) => (
                        <tr key={member.id}>
                          <td>
                            <strong className="cert-no">{member.memberCode}</strong>
                          </td>
                          <td>
                            <strong>{member.fullName}</strong>
                            <span className="cert-sub">{member.email}</span>
                          </td>
                          <td>{member.phone || '—'}</td>
                          <td>
                            {member.enrolledCourses && member.enrolledCourses.length > 0 ? (
                              <div style={{ display: 'grid', gap: 4 }}>
                                {member.enrolledCourses.map((ec, idx) => (
                                  <span
                                    key={`${ec.courseTitle}-${idx}`}
                                    className={`tag-pill${
                                      ec.status === 'Active' || ec.status === 'Completed'
                                        ? ' is-linked'
                                        : ''
                                    }`}
                                    style={{ justifySelf: 'start' }}
                                  >
                                    {ec.courseTitle} ({ec.status})
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="cert-sub">Not enrolled yet</span>
                            )}
                          </td>
                          <td>{member.certificateCount}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            {formatReadableDate(member.createdAt)}
                          </td>
                          <td>
                            <div className="cert-actions">
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => handlePrefillEnroll(member)}
                              >
                                Enroll
                              </button>
                              <button
                                type="button"
                                className="btn btn-navy btn-sm"
                                onClick={() => handlePrefillMember(member)}
                              >
                                Upload Cert
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger-outline btn-sm"
                                onClick={() => handleDeleteMember(member)}
                              >
                                Remove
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
          )}

          {/* Course Enrolments Tab */}
          {tab === 'enrollments' && (
            <div className="admin-grid">
              <div className="panel">
                <div className="panel-head">
                  <h2>Enroll Member in a Course</h2>
                </div>
                <div className="panel-body">
                  <form className="auth-form" onSubmit={handleAddEnrollment}>
                    <div className="field">
                      <label htmlFor="en-email">Registered Member Email *</label>
                      <input
                        id="en-email"
                        type="email"
                        list="registered-member-emails-enroll"
                        placeholder="Enter registered email"
                        value={enMemberEmail}
                        onChange={(e) => setEnMemberEmail(e.target.value)}
                        required
                      />
                      <datalist id="registered-member-emails-enroll">
                        {users.map((m) => (
                          <option key={m.id} value={m.email}>
                            {m.fullName} ({m.memberCode})
                          </option>
                        ))}
                      </datalist>
                      {(() => {
                        const trimmed = enMemberEmail.trim().toLowerCase();
                        const match = trimmed
                          ? users.find((m) => m.email.toLowerCase() === trimmed)
                          : null;
                        if (match) {
                          return (
                            <span
                              className="field-hint"
                              style={{ color: 'var(--green)', fontWeight: 600 }}
                            >
                              Registered member verified: {match.fullName} ({match.memberCode})
                            </span>
                          );
                        }
                        return (
                          <span className="field-hint">
                            Only registered members in MongoDB can be enrolled.
                          </span>
                        );
                      })()}
                    </div>

                    <div className="field">
                      <label htmlFor="en-course-preset">Course / Class *</label>
                      <select
                        id="en-course-preset"
                        value={enCoursePreset}
                        onChange={(e) => handleCoursePresetChange(e.target.value)}
                      >
                        {COURSE_OPTIONS.map((c) => (
                          <option key={c.title} value={c.title}>
                            {c.title}
                          </option>
                        ))}
                        <option value="__custom__">Other / Custom Course...</option>
                      </select>
                    </div>

                    {enCoursePreset === '__custom__' && (
                      <div className="field">
                        <label htmlFor="en-custom-course">Custom Course Title *</label>
                        <input
                          id="en-custom-course"
                          type="text"
                          placeholder="Enter course title"
                          value={enCustomCourse}
                          onChange={(e) => setEnCustomCourse(e.target.value)}
                          required
                        />
                      </div>
                    )}

                    <div className="auth-row-2">
                      <div className="field">
                        <label htmlFor="en-date">Enrolment Date *</label>
                        <input
                          id="en-date"
                          type="date"
                          value={enDate}
                          onChange={(e) => setEnDate(e.target.value)}
                          required
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="en-status">Status *</label>
                        <select
                          id="en-status"
                          value={enStatus}
                          onChange={(e) => setEnStatus(e.target.value)}
                        >
                          <option value="Active">Active</option>
                          <option value="Completed">Completed</option>
                          <option value="Paused">Paused</option>
                        </select>
                      </div>
                    </div>

                    <div className="auth-row-2">
                      <div className="field">
                        <label htmlFor="en-batch">Batch / Timing (Optional)</label>
                        <input
                          id="en-batch"
                          type="text"
                          placeholder="e.g. Morning 6:00 AM"
                          value={enBatch}
                          onChange={(e) => setEnBatch(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="en-code">Course Code (Optional)</label>
                        <input
                          id="en-code"
                          type="text"
                          placeholder="e.g. TTC-200"
                          value={enCourseCode}
                          onChange={(e) => setEnCourseCode(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="en-notes">Admin Note (Optional)</label>
                      <input
                        id="en-notes"
                        type="text"
                        placeholder="Optional note visible to member"
                        value={enNotes}
                        onChange={(e) => setEnNotes(e.target.value)}
                      />
                    </div>

                    <button type="submit" className="btn btn-saffron" disabled={enSaving}>
                      {enSaving ? 'Saving Enrolment...' : 'Save Course Enrolment'}
                    </button>
                  </form>
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <h2>Enrolled Members List</h2>
                  <button
                    type="button"
                    className="btn-link-light"
                    onClick={() => loadEnrollments(enrollmentSearch)}
                    disabled={enrollmentsLoading}
                  >
                    Refresh
                  </button>
                </div>
                <div className="panel-body admin-toolbar">
                  <form
                    className="verify-input-row"
                    onSubmit={(e) => {
                      e.preventDefault();
                      loadEnrollments(enrollmentSearch);
                    }}
                  >
                    <input
                      type="search"
                      placeholder="Search by member name, email, course, or batch"
                      value={enrollmentSearch}
                      onChange={(e) => setEnrollmentSearch(e.target.value)}
                    />
                    <button type="submit" className="btn btn-navy btn-sm">
                      Search
                    </button>
                    {enrollmentSearch && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setEnrollmentSearch('');
                          loadEnrollments('');
                        }}
                      >
                        Clear
                      </button>
                    )}
                  </form>
                </div>
                {enrollmentsLoading ? (
                  <div className="panel-body">Loading enrolments...</div>
                ) : enrollments.length === 0 ? (
                  <div className="panel-body empty-state">
                    <h3>No course enrolments yet</h3>
                    <p>
                      Use the form on the left to assign a registered member to a course or class.
                    </p>
                  </div>
                ) : (
                  <div className="data-table-wrap" style={{ border: 0 }}>
                    <table className="data-table cert-table">
                      <thead>
                        <tr>
                          <th>Member</th>
                          <th>Course</th>
                          <th>Enrolled</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {enrollments.map((en) => (
                          <tr key={en.id}>
                            <td>
                              <strong>{en.memberName}</strong>
                              <span className="cert-sub">{en.memberEmail}</span>
                            </td>
                            <td>
                              <strong className="cert-course">{en.courseTitle}</strong>
                              <span className="cert-sub">
                                {[en.courseCode, en.batch].filter(Boolean).join(' · ') || '—'}
                              </span>
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              {formatReadableDate(en.enrolledDate)}
                            </td>
                            <td>
                              <select
                                aria-label={`Status for ${en.memberName} in ${en.courseTitle}`}
                                value={en.status}
                                onChange={(e) =>
                                  handleUpdateEnrollmentStatus(en.id, e.target.value)
                                }
                              >
                                <option value="Active">Active</option>
                                <option value="Completed">Completed</option>
                                <option value="Paused">Paused</option>
                              </select>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-danger-outline btn-sm"
                                onClick={() => handleDeleteEnrollment(en)}
                              >
                                Remove
                              </button>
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
                <span>
                  {previewCert.recipientName} ({previewCert.recipientEmail}) —{' '}
                  {previewCert.courseTitle}
                </span>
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
