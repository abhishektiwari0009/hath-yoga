import { useState } from 'react';

function formatDate(isoDate) {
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

export default function CertificateVerifyPanel() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleVerify = async (e) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setError('Enter a certificate number such as NIHY-2026-TTC-0041.');
      setResult(null);
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch(
        `/api/certificates/verify?code=${encodeURIComponent(trimmed)}`,
      );
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setError(data?.error || 'Certificate not found in our database.');
      } else {
        setResult(data.certificate);
      }
    } catch {
      setError('Could not reach the verification server. Please ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="panel">
      <div className="panel-head">
        <h3>Verify a Certificate</h3>
      </div>
      <div className="panel-body">
        <p className="auth-helper">
          Check whether a course completion certificate is registered in the NIHY database.
        </p>
        <form className="verify-form" onSubmit={handleVerify} noValidate>
          <div className="field">
            <label htmlFor="verify-code">Certificate Number</label>
            <div className="verify-input-row">
              <input
                id="verify-code"
                type="text"
                placeholder="NIHY-2026-TTC-0041"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <button type="submit" className="btn btn-navy" disabled={loading}>
                {loading ? 'Checking...' : 'Verify'}
              </button>
            </div>
          </div>
        </form>

        {error && (
          <p className="form-err" role="alert" style={{ marginTop: 10 }}>
            {error}
          </p>
        )}

        {result && (
          <div className="verify-result" role="status">
            <strong>Valid Certificate Record</strong>
            <dl>
              <div>
                <dt>Holder</dt>
                <dd>{result.recipientName}</dd>
              </div>
              <div>
                <dt>Course</dt>
                <dd>{result.courseTitle}</dd>
              </div>
              <div>
                <dt>Completed</dt>
                <dd>{formatDate(result.completionDate)}</dd>
              </div>
              <div>
                <dt>Certificate No.</dt>
                <dd>{result.certificateNumber}</dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}
