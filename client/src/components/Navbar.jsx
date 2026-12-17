export default function Navbar({ user, activeView, onNavigate, onLogout }) {
  return (
    <header className="ep-header">
      <div
        className="ep-brand"
        style={{ cursor: 'pointer' }}
        onClick={() => onNavigate('dashboard')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onNavigate('dashboard')}
      >
        <div className="ep-logo" aria-hidden="true">EP</div>
        <div>
          <div className="ep-title">EduPrep</div>
          <div className="ep-slogan">Prepare before you appear in exam</div>
        </div>
      </div>

      {user && (
        <div className="ep-user-bar">
          {user.role === 'admin' && (
            <button
              type="button"
              className="ep-btn-logout"
              onClick={() =>
                onNavigate(activeView === 'admin' ? 'dashboard' : 'admin')
              }
            >
              {activeView === 'admin' ? 'Student View' : 'Manage MCQs'}
            </button>
          )}
          <span className="ep-user-pill">
            Signed in as <strong>{user.fullName}</strong> ({user.rollNumber})
          </span>
          <button type="button" className="ep-btn-logout" onClick={onLogout}>
            Log out
          </button>
        </div>
      )}
    </header>
  );
}