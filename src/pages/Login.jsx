import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CertificateVerifyPanel from '../components/CertificateVerifyPanel';

export default function Login() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/portal';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Member Login | National Institute of Hatha Yoga, Jaipur';
  }, []);

  if (!loading && user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await login({ email: trimmedEmail, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(
        err.message ||
          'Unable to sign in. Please verify your credentials and ensure the server is running.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <>
      <section className="page-banner" aria-labelledby="login-title">
        <div className="wrap">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Member Login</span>
          </nav>
          <h1 id="login-title">Member Login</h1>
          <p>
            Sign in with your registered email to view and download official certificates for your
            completed yoga courses.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap auth-grid">
          <div className="auth-side">
            <div className="panel">
              <div className="panel-head">
                <h2>Sign In to Your Account</h2>
                <Link to="/signup">Create Account</Link>
              </div>
              <div className="panel-body">
                <form className="auth-form" onSubmit={handleSubmit} noValidate>
                  <div className="field">
                    <label htmlFor="login-email">Registered Email Address</label>
                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="Enter your registered email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="login-password">Password</label>
                    <div className="pw-wrap">
                      <input
                        id="login-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className="pw-toggle"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword((v) => !v)}
                      >
                        {showPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <p className="form-err" role="alert">
                      {error}
                    </p>
                  )}

                  <div className="auth-actions">
                    <button type="submit" className="btn btn-saffron" disabled={submitting}>
                      {submitting ? 'Signing In...' : 'Sign In & View Certificates'}
                    </button>
                  </div>
                </form>

                <div className="auth-switch">
                  <span>New member who completed a course?</span>{' '}
                  <Link to="/signup">Create a member account</Link>
                </div>
              </div>
            </div>

            <CertificateVerifyPanel />
          </div>

          <aside className="auth-side">
            <div className="panel">
              <div className="panel-head">
                <h3>What You Can Access</h3>
              </div>
              <div className="panel-body">
                <ul className="check-list">
                  <li>Download official PDF certificates stored in the NIHY database</li>
                  <li>Preview certificates with your completion date, duration, and grade</li>
                  <li>Automatic linking of past certificates registered to your email</li>
                </ul>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h3>Sample Portal Accounts</h3>
              </div>
              <div className="panel-body">
                <p className="auth-helper">
                  Use a pre-seeded account from the local SQLite database to test downloading and
                  issuing certificates.
                </p>
                <div className="demo-grid">
                  <div className="demo-row">
                    <div>
                      <strong>Member (2 Certificates)</strong>
                      <span>ananya.sharma@nihyjaipur.in / Yoga@2026</span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => fillDemo('ananya.sharma@nihyjaipur.in', 'Yoga@2026')}
                    >
                      Fill
                    </button>
                  </div>
                  <div className="demo-row">
                    <div>
                      <strong>Institute Admin</strong>
                      <span>admin@nihyjaipur.in / Admin@2026</span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => fillDemo('admin@nihyjaipur.in', 'Admin@2026')}
                    >
                      Fill
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
