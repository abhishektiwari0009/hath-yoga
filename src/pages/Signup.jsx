import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Signup() {
  const { user, loading, signup } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Member Sign Up | National Institute of Hatha Yoga, Jaipur';
  }, []);

  if (!loading && user) {
    return <Navigate to="/portal" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your full name as it appears on your course record.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter your confirmation password.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const data = await signup({
        fullName: trimmedName,
        email: trimmedEmail,
        phone: phone.trim(),
        password,
      });
      navigate('/portal', {
        replace: true,
        state: {
          welcomeLinkedCount: data.linkedCertificates || 0,
        },
      });
    } catch (err) {
      setError(
        err.message || 'Could not create your account right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="page-banner" aria-labelledby="signup-title">
        <div className="wrap">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Sign Up</span>
          </nav>
          <h1 id="signup-title">Member Registration</h1>
          <p>
            Create your member account to claim and download official PDF certificates for courses
            completed at National Institute of Hatha Yoga, Jaipur.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap auth-grid">
          <div className="panel">
            <div className="panel-head">
              <h2>Create a Member Account</h2>
              <Link to="/login">Already Registered?</Link>
            </div>
            <div className="panel-body">
              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                <div className="field">
                  <label htmlFor="su-name">Full Name *</label>
                  <input
                    id="su-name"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    placeholder="Enter your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="su-email">Email Address *</label>
                  <input
                    id="su-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    aria-describedby="su-email-help"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  <span id="su-email-help" className="field-hint">
                    Use the same email submitted during course enrolment so your certificates link
                    automatically.
                  </span>
                </div>

                <div className="field">
                  <label htmlFor="su-phone">Phone / WhatsApp Number (Optional)</label>
                  <input
                    id="su-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+91 98XXX XXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <div className="auth-row-2">
                  <div className="field">
                    <label htmlFor="su-password">Password *</label>
                    <div className="pw-wrap">
                      <input
                        id="su-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        aria-describedby="su-pw-rule"
                        placeholder="Create a password"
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
                    <span id="su-pw-rule" className="field-hint">
                      Minimum 8 characters.
                    </span>
                  </div>

                  <div className="field">
                    <label htmlFor="su-confirm">Confirm Password *</label>
                    <input
                      id="su-confirm"
                      name="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Repeat your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {error && (
                  <p className="form-err" role="alert">
                    {error}
                  </p>
                )}

                <div className="auth-actions">
                  <button type="submit" className="btn btn-saffron" disabled={submitting}>
                    {submitting ? 'Creating Account...' : 'Create Account & Continue'}
                  </button>
                </div>
              </form>

              <div className="auth-switch">
                <span>Already have a member account?</span> <Link to="/login">Sign in here</Link>
              </div>
            </div>
          </div>

          <aside className="auth-side">
            <div className="panel">
              <div className="panel-head">
                <h3>Automatic Certificate Linking</h3>
              </div>
              <div className="panel-body">
                <p className="auth-helper">
                  When the yogshala issues a course certificate, it is recorded in our SQLite
                  database under your email address. As soon as you register with that email, all
                  completed certificates appear immediately in your portal.
                </p>
                <div className="info-note">
                  <strong>Try auto-linking:</strong> Register using{' '}
                  <span>rohan.mehta@nihyjaipur.in</span> to see his pre-issued{' '}
                  <span>3 Months Pranayama Certificate</span> link automatically.
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h3>Need Help Finding a Record?</h3>
              </div>
              <div className="panel-body">
                <p className="auth-helper">
                  If you completed a batch before 2026 or used a different email address, reach out
                  to the yogshala office and we will link your certificate to your member account.
                </p>
                <Link className="btn btn-outline btn-sm" to="/contact?topic=Something%20else">
                  Contact Institute Office
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
