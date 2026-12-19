import { useEffect, useMemo, useState } from 'react';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];

async function apiRequest(path, { token, ...options } = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const validationMessage = result.errors?.map((error) => error.message).join(' ');
    throw new Error(validationMessage || result.message || 'Something went wrong. Please try again.');
  }
  return result;
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('jobtrail_token'));
  const [user, setUser] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All applications');
  const [editorApplication, setEditorApplication] = useState(undefined);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setUser(null);
      setApplications([]);
      return undefined;
    }

    let active = true;
    setLoading(true);
    Promise.all([
      apiRequest('/auth/me', { token }),
      apiRequest('/applications', { token })
    ])
      .then(([profile, result]) => {
        if (!active) return;
        setUser(profile.data.user);
        setApplications(result.data);
        setNotice('');
      })
      .catch((error) => {
        if (!active) return;
        localStorage.removeItem('jobtrail_token');
        setToken(null);
        setNotice(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const visibleApplications = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return applications.filter((application) => {
      const matchesStatus = statusFilter === 'All applications' || application.status === statusFilter;
      const matchesQuery =
        !normalizedQuery ||
        `${application.company} ${application.role}`.toLowerCase().includes(normalizedQuery);
      return matchesStatus && matchesQuery;
    });
  }, [applications, query, statusFilter]);

  const counts = useMemo(
    () =>
      applications.reduce(
        (total, application) => {
          total[application.status] = (total[application.status] || 0) + 1;
          return total;
        },
        { Applied: 0, Interview: 0, Offer: 0, Rejected: 0 }
      ),
    [applications]
  );

  async function handleAuthentication(event, mode) {
    event.preventDefault();
    setNotice('');
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    try {
      const result = await apiRequest(`/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      localStorage.setItem('jobtrail_token', result.data.token);
      setUser(result.data.user);
      setToken(result.data.token);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveApplication(event) {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());
    const editing = Boolean(editorApplication);
    const path = editing ? `/applications/${editorApplication._id}` : '/applications';

    try {
      const result = await apiRequest(path, {
        token,
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      });
      setApplications((current) =>
        editing
          ? current.map((application) =>
              application._id === result.data._id ? result.data : application
            )
          : [result.data, ...current]
      );
      setEditorApplication(undefined);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteApplication(application) {
    if (!window.confirm(`Remove the ${application.role} application at ${application.company}?`)) return;
    setNotice('');
    try {
      await apiRequest(`/applications/${application._id}`, { token, method: 'DELETE' });
      setApplications((current) => current.filter((item) => item._id !== application._id));
    } catch (error) {
      setNotice(error.message);
    }
  }

  function signOut() {
    localStorage.removeItem('jobtrail_token');
    setToken(null);
    setUser(null);
    setApplications([]);
    setNotice('');
  }

  if (!token) {
    return <AuthScreen onSubmit={handleAuthentication} notice={notice} saving={saving} />;
  }

  if (loading || !user) {
    return (
      <main className="loading-screen" aria-live="polite">
        <span className="brand-mark">J</span>
        <p>Getting your job search ready…</p>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="JobTrail home">
          <span className="brand-mark">J</span>
          <span>jobtrail<span className="brand-period">.</span></span>
        </a>
        <div className="sidebar-label">WORKSPACE</div>
        <button className="nav-item active" type="button">
          <span aria-hidden="true">▦</span> My applications
        </button>
        <div className="sidebar-tip">
          <span className="tip-icon" aria-hidden="true">✦</span>
          <strong>Keep going.</strong>
          <p>Every application is a step closer to your next opportunity.</p>
          <div className="tip-progress"><span /></div>
          <small>{applications.length} steps taken so far</small>
        </div>
        <div className="sidebar-profile">
          <div className="avatar">{user.name?.trim().charAt(0).toUpperCase() || 'J'}</div>
          <div className="profile-copy">
            <strong>{user.name}</strong>
            <span>Candidate</span>
          </div>
          <button className="icon-button signout-button" onClick={signOut} type="button" aria-label="Sign out" title="Sign out">
            ↗
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>My applications</strong></div>
          <div className="topbar-right">
            <span className="today-label">{new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date())}</span>
            <div className="avatar avatar-small">{user.name?.trim().charAt(0).toUpperCase() || 'J'}</div>
          </div>
        </header>

        <section className="dashboard">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">YOUR CAREER, IN MOTION</p>
              <h1>Good to see you, {user.name?.split(' ')[0]}<span className="heading-period">.</span></h1>
              <p className="welcome-copy">A little progress every day adds up to something great.</p>
            </div>
            <button className="primary-button add-button" type="button" onClick={() => setEditorApplication(null)}>
              <span aria-hidden="true">＋</span> Add application
            </button>
          </div>

          {notice && <div className="notice" role="alert">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss message">×</button></div>}

          <section className="stats-grid" aria-label="Application summary">
            <StatCard label="Total applications" value={applications.length} detail="Your opportunities in one place" icon="↗" tone="blue" />
            <StatCard label="In progress" value={counts.Applied + counts.Interview} detail="Applications still moving" icon="◷" tone="yellow" />
            <StatCard label="Interviews" value={counts.Interview} detail="A chance to make an impression" icon="✳" tone="purple" />
            <StatCard label="Offers" value={counts.Offer} detail="The hard work is paying off" icon="✦" tone="green" />
          </section>

          <section className="applications-panel">
            <div className="panel-heading">
              <div>
                <h2>Application tracker</h2>
                <p>Keep every opportunity moving forward.</p>
              </div>
              <div className="search-wrap">
                <span aria-hidden="true">⌕</span>
                <input
                  aria-label="Search applications"
                  placeholder="Search company or role"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
            </div>

            <div className="filter-row" role="group" aria-label="Filter applications by status">
              {['All applications', ...STATUSES].map((status) => (
                <button
                  className={`filter-chip ${statusFilter === status ? 'selected' : ''}`}
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                >
                  {status}
                  {status === 'All applications' && <span className="filter-count">{applications.length}</span>}
                </button>
              ))}
            </div>

            <div className="list-header">
              <span>COMPANY &amp; ROLE</span><span>STATUS</span><span>APPLIED</span><span>ACTIONS</span>
            </div>
            {visibleApplications.length ? (
              <div className="application-list">
                {visibleApplications.map((application) => (
                  <ApplicationRow
                    application={application}
                    key={application._id}
                    onEdit={() => setEditorApplication(application)}
                    onDelete={() => deleteApplication(application)}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-art" aria-hidden="true">↗</div>
                <h3>{applications.length ? 'No matches just yet' : 'Your next opportunity starts here'}</h3>
                <p>{applications.length ? 'Try another search or status filter.' : 'Add your first application and keep your search organized.'}</p>
                {!applications.length && (
                  <button className="primary-button" type="button" onClick={() => setEditorApplication(null)}>
                    <span aria-hidden="true">＋</span> Add your first application
                  </button>
                )}
              </div>
            )}
            <footer className="panel-footer">
              Showing <strong>{visibleApplications.length}</strong> of <strong>{applications.length}</strong> applications
              <span>Updated just now <i className="live-dot" /></span>
            </footer>
          </section>
          <footer className="page-footer"><span>Made for the next chapter.</span><span>JobTrail <b>·</b> Internship search, organized.</span></footer>
        </section>
      </main>

      {editorApplication !== undefined && (
        <ApplicationDialog
          application={editorApplication}
          saving={saving}
          onClose={() => setEditorApplication(undefined)}
          onSubmit={saveApplication}
        />
      )}
    </div>
  );
}

function AuthScreen({ onSubmit, notice, saving }) {
  const [mode, setMode] = useState('login');
  const registering = mode === 'register';

  return (
    <main className="auth-layout">
      <section className="auth-story">
        <a className="brand brand-light" href="#" aria-label="JobTrail home">
          <span className="brand-mark">J</span>
          <span>jobtrail<span className="brand-period">.</span></span>
        </a>
        <div className="story-copy">
          <div className="story-tag"><span /> THE SEARCH IS ON</div>
          <h1>Your next<br />chapter starts<br />with a <em>yes.</em></h1>
          <p>Make the internship search feel less like a maze and more like a plan.</p>
          <div className="story-note">
            <div className="note-avatars"><span>J</span><span>M</span><span>A</span><span>+</span></div>
            <span>Small steps. Big beginnings.</span>
          </div>
        </div>
        <div className="story-decoration decoration-one" />
        <div className="story-decoration decoration-two" />
        <footer className="auth-footnote">A little closer, every day. <span>✦</span></footer>
      </section>

      <section className="auth-form-side">
        <div className="auth-mobile-brand">
          <a className="brand" href="#"><span className="brand-mark">J</span><span>jobtrail<span className="brand-period">.</span></span></a>
        </div>
        <div className="auth-card">
          <div className="auth-heading">
            <p className="eyebrow">{registering ? 'YOUR NEXT CHAPTER' : 'WELCOME BACK'}</p>
            <h2>{registering ? 'Create your account' : 'Pick up where you left off.'}</h2>
            <p>{registering ? 'Start keeping your internship search on track.' : 'Sign in to see how far you’ve come.'}</p>
          </div>
          {notice && <div className="notice" role="alert">{notice}</div>}
          <form onSubmit={(event) => onSubmit(event, mode)}>
            {registering && (
              <label className="form-field">
                <span>Full name</span>
                <input name="name" type="text" placeholder="e.g. Alex Morgan" autoComplete="name" minLength="2" maxLength="50" required />
              </label>
            )}
            <label className="form-field">
              <span>Email address</span>
              <input name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
            </label>
            <label className="form-field">
              <span>Password</span>
              <input name="password" type="password" placeholder="At least 6 characters" autoComplete={registering ? 'new-password' : 'current-password'} minLength="6" required />
            </label>
            <button className="primary-button auth-submit" type="submit" disabled={saving}>
              {saving ? 'One moment…' : registering ? 'Create account' : 'Sign in'}
              {!saving && <span aria-hidden="true">→</span>}
            </button>
          </form>
          <div className="auth-switch">
            {registering ? 'Already have an account?' : 'New to JobTrail?'}
            <button type="button" onClick={() => setMode(registering ? 'login' : 'register')}>
              {registering ? 'Sign in' : 'Create an account'}
            </button>
          </div>
          <div className="auth-security"><span aria-hidden="true">◇</span> Your information stays private and secure.</div>
        </div>
        <div className="auth-bottom">© {new Date().getFullYear()} JobTrail <span>·</span> Built for your next big thing.</div>
      </section>
    </main>
  );
}

function StatCard({ label, value, detail, icon, tone }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`} aria-hidden="true">{icon}</div>
      <p className="stat-label">{label}</p>
      <div className="stat-value">{value}</div>
      <p className="stat-detail">{detail}</p>
      <span className={`stat-spark ${tone}`} aria-hidden="true">⌁</span>
    </article>
  );
}

function ApplicationRow({ application, onEdit, onDelete }) {
  const initials = application.company
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
  const appliedDate = application.appliedDate
    ? new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(application.appliedDate))
    : '—';

  return (
    <article className="application-row">
      <div className="company-cell">
        <div className={`company-logo logo-${initials.charCodeAt(0) % 5}`}>{initials}</div>
        <div className="company-copy">
          <strong>{application.company}</strong>
          <span>{application.role}</span>
        </div>
      </div>
      <div><span className={`status-pill status-${application.status.toLowerCase()}`}><i />{application.status}</span></div>
      <time dateTime={application.appliedDate || undefined}>{appliedDate}</time>
      <div className="row-actions">
        <button className="icon-button" onClick={onEdit} type="button" aria-label={`Edit ${application.company} application`} title="Edit">✎</button>
        <button className="icon-button delete-action" onClick={onDelete} type="button" aria-label={`Delete ${application.company} application`} title="Delete">×</button>
      </div>
    </article>
  );
}

function ApplicationDialog({ application, saving, onClose, onSubmit }) {
  const editing = Boolean(application);
  return (
    <div className="dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="application-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">{editing ? 'KEEP IT UP TO DATE' : 'A NEW OPPORTUNITY'}</p>
            <h2 id="dialog-title">{editing ? 'Edit application' : 'Add an application'}</h2>
          </div>
          <button className="icon-button close-button" type="button" onClick={onClose} aria-label="Close dialog">×</button>
        </div>
        <form className="application-form" onSubmit={onSubmit}>
          <label className="form-field">
            <span>Company <b>*</b></span>
            <input name="company" defaultValue={application?.company || ''} placeholder="e.g. Acme Studio" maxLength="100" required autoFocus />
          </label>
          <label className="form-field">
            <span>Role <b>*</b></span>
            <input name="role" defaultValue={application?.role || ''} placeholder="e.g. Product design intern" maxLength="100" required />
          </label>
          <div className="form-columns">
            <label className="form-field">
              <span>Status</span>
              <select name="status" defaultValue={application?.status || 'Applied'}>
                {STATUSES.map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>
            <label className="form-field">
              <span>Job link</span>
              <input name="jobLink" type="url" defaultValue={application?.jobLink || ''} placeholder="https://…" />
            </label>
          </div>
          <label className="form-field">
            <span>Notes <small>Optional</small></span>
            <textarea name="notes" defaultValue={application?.notes || ''} placeholder="Add a reminder or a little context…" rows="3" />
          </label>
          <div className="dialog-actions">
            <button className="secondary-button" type="button" onClick={onClose}>Cancel</button>
            <button className="primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Save application'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default App;
