
import React, { useState } from 'react';
import { PageView, UserProfile } from '../types';

interface NavbarProps {
  currentView: PageView;
  setCurrentView: (view: PageView) => void;
  darkMode: boolean;
  setDarkMode: React.Dispatch<React.SetStateAction<boolean>>;
  user: UserProfile | null;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  darkMode,
  setDarkMode,
  user,
  onLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (view: PageView) => {
    setCurrentView(view);
    setMobileMenuOpen(false);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const navClass = (view: PageView) =>
    `nav-link border-0 bg-transparent py-1.5 px-2.5 rounded-pill text-start w-100 ${
      currentView === view
        ? 'active fw-bold text-primary bg-primary-subtle'
        : 'text-body-secondary'
    }`;

  return (
    <nav className="navbar navbar-expand-lg sticky-top glass-nav py-2 px-3 px-md-4">
      <div className="container-fluid max-w-7xl">

        {/* BRAND LOGO */}
        <button
          onClick={() => handleNavClick('landing')}
          className="navbar-brand d-flex align-items-center gap-2 border-0 bg-transparent p-0 text-start"
        >
          <div
            className="d-flex align-items-center justify-content-center rounded-3 bg-gradient-accent text-white shadow-sm"
            style={{ width: '38px', height: '38px' }}
          >
            <i className="bi bi-mortarboard-fill fs-5"></i>
          </div>

          <div>
            <span className="fw-extrabold fs-5 tracking-tight d-block text-body lh-1">
              Campus Companion
            </span>

            <span
              className="text-muted xsmall"
              style={{
                fontSize: '0.68rem',
                letterSpacing: '0.05em',
              }}
            >
              STUDENT PORTAL
            </span>
          </div>
        </button>

        {/* HEADER ACTIONS */}
        <div className="d-flex align-items-center gap-2 order-lg-3">

          {/* DARK MODE */}
          <button
            onClick={() => setDarkMode((previous) => !previous)}
            className="btn btn-outline-secondary rounded-circle d-flex align-items-center justify-content-center border-0 shadow-none"
            style={{
              width: '40px',
              height: '40px',
              backgroundColor: 'rgba(148, 163, 184, 0.12)',
            }}
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Dark Mode"
          >
            <i
              className={`bi ${
                darkMode
                  ? 'bi-sun-fill text-warning'
                  : 'bi-moon-stars-fill text-primary'
              } fs-5`}
            ></i>
          </button>

          {/* LOGGED-IN USER */}
          {user ? (
            <div className="dropdown">
              <button
                className="btn btn-light rounded-pill border-0 d-flex align-items-center gap-2 px-3 py-1 shadow-sm glass-card"
                type="button"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="rounded-circle"
                  style={{
                    width: '28px',
                    height: '28px',
                    objectFit: 'cover',
                  }}
                />

                <span className="fw-semibold d-none d-sm-inline small text-body">
                  {user.name.split(' ')[0]}
                </span>

                <i className="bi bi-chevron-down small text-muted"></i>
              </button>

              <ul className="dropdown-menu dropdown-menu-end glass-modal shadow-lg border-0 rounded-4 p-2 mt-2">
                <li className="px-3 py-2 border-bottom border-subtle">
                  <div className="fw-bold small">{user.name}</div>

                  <div className="text-muted xsmall" style={{ fontSize: '0.75rem' }}>
                    {user.email}
                  </div>

                  <span className="badge bg-primary-subtle text-primary mt-1 rounded-pill">
                    {user.role || 'Student'}
                  </span>
                </li>

                <li>
                  <button
                    className="dropdown-item rounded-3 mt-1 d-flex align-items-center gap-2 py-2"
                    onClick={() => handleNavClick('dashboard')}
                  >
                    <i className="bi bi-speedometer2 text-primary"></i>
                    Dashboard
                  </button>
                </li>

                <li>
                  <button
                    className="dropdown-item rounded-3 d-flex align-items-center gap-2 py-2"
                    onClick={() => handleNavClick('profile')}
                  >
                    <i className="bi bi-person-badge text-primary"></i>
                    Student Profile
                  </button>
                </li>

                <li>
                  <button
                    className="dropdown-item rounded-3 d-flex align-items-center gap-2 py-2"
                    onClick={() => handleNavClick('announcements')}
                  >
                    <i className="bi bi-megaphone text-primary"></i>
                    Announcements
                  </button>
                </li>

                <li>
                  <button
                    className="dropdown-item rounded-3 d-flex align-items-center gap-2 py-2"
                    onClick={() => handleNavClick('feedback')}
                  >
                    <i className="bi bi-chat-square-text text-primary"></i>
                    Student Feedback
                  </button>
                </li>

                <li>
                  <button
                    className="dropdown-item rounded-3 d-flex align-items-center gap-2 py-2"
                    onClick={() => handleNavClick('lost-and-found')}
                  >
                    <i className="bi bi-search text-primary"></i>
                    Lost & Found
                  </button>
                </li>

                <li>
                  <button
                    className="dropdown-item rounded-3 d-flex align-items-center gap-2 py-2 text-danger"
                    onClick={onLogout}
                  >
                    <i className="bi bi-box-arrow-right"></i>
                    Log Out
                  </button>
                </li>
              </ul>
            </div>
          ) : (
            <div className="d-none d-sm-flex align-items-center gap-2">
              <button
                onClick={() => handleNavClick('login')}
                className={`btn btn-link text-decoration-none fw-semibold rounded-pill px-3 py-2 ${
                  currentView === 'login' ? 'text-primary fw-bold' : 'text-body'
                }`}
              >
                Log In
              </button>

              <button
                onClick={() => handleNavClick('register')}
                className="btn btn-primary rounded-pill fw-semibold px-4 py-2 shadow-sm bg-gradient-accent border-0"
              >
                Register
              </button>
            </div>
          )}

          {/* MOBILE MENU BUTTON */}
          <button
            onClick={() => setMobileMenuOpen((previous) => !previous)}
            className="navbar-toggler border-0 shadow-none p-2 rounded-circle d-lg-none"
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={mobileMenuOpen}
          >
            <i
              className={`bi ${
                mobileMenuOpen ? 'bi-x-lg' : 'bi-list'
              } fs-3 text-body`}
            ></i>
          </button>
        </div>

        {/* MAIN NAVIGATION */}
        <div
          className={`collapse navbar-collapse ${
            mobileMenuOpen ? 'show mt-3 p-3 rounded-4 glass-card' : ''
          }`}
          id="navbarNav"
        >
          <ul className="navbar-nav mx-auto align-items-lg-center gap-1 gap-lg-1 fw-medium small">

            <li className="nav-item">
              <button
                onClick={() => handleNavClick('landing')}
                className={`nav-link border-0 bg-transparent py-1.5 px-2.5 rounded-pill text-start w-100 ${
                  currentView === 'landing' || currentView === 'home'
                    ? 'active fw-bold text-primary bg-primary-subtle'
                    : 'text-body-secondary'
                }`}
              >
                <i className="bi bi-house me-1"></i>
                Home
              </button>
            </li>

            <li className="nav-item">
              <button onClick={() => handleNavClick('dashboard')} className={navClass('dashboard')}>
                <i className="bi bi-speedometer2 me-1"></i>
                Dashboard
              </button>
            </li>

            <li className="nav-item">
              <button onClick={() => handleNavClick('routine')} className={navClass('routine')}>
                <i className="bi bi-calendar-week me-1"></i>
                Routine
              </button>
            </li>

            <li className="nav-item">
              <button onClick={() => handleNavClick('assignments')} className={navClass('assignments')}>
                <i className="bi bi-journal-check me-1"></i>
                Assignments
              </button>
            </li>

            <li className="nav-item">
              <button onClick={() => handleNavClick('attendance')} className={navClass('attendance')}>
                <i className="bi bi-clipboard-check me-1"></i>
                Attendance
              </button>
            </li>

            <li className="nav-item">
              <button onClick={() => handleNavClick('cgpa')} className={navClass('cgpa')}>
                <i className="bi bi-calculator me-1"></i>
                CGPA
              </button>
            </li>

            <li className="nav-item">
              <button onClick={() => handleNavClick('notes')} className={navClass('notes')}>
                <i className="bi bi-journal-text me-1"></i>
                Notes
              </button>
            </li>

            {/* ANNOUNCEMENTS */}
            <li className="nav-item">
              <button onClick={() => handleNavClick('announcements')} className={navClass('announcements')}>
                <i className="bi bi-megaphone me-1"></i>
                Announcements
              </button>
            </li>

            <li className="nav-item">
              <button onClick={() => handleNavClick('feedback')} className={navClass('feedback')}>
                <i className="bi bi-chat-square-text me-1"></i>
                Feedback
              </button>
            </li>

            <li className="nav-item">
              <button onClick={() => handleNavClick('lost-and-found')} className={navClass('lost-and-found')}>
                <i className="bi bi-search me-1"></i>
                Lost & Found
              </button>
            </li>

            <li className="nav-item">
              <button onClick={() => handleNavClick('about')} className={navClass('about')}>
                <i className="bi bi-info-circle me-1"></i>
                About
              </button>
            </li>

            <li className="nav-item">
              <button onClick={() => handleNavClick('contact')} className={navClass('contact')}>
                <i className="bi bi-envelope me-1"></i>
                Contact
              </button>
            </li>
          </ul>

          {/* MOBILE LOGIN AND REGISTER */}
          {!user && (
            <div className="d-flex d-sm-none flex-column gap-2 mt-3 pt-3 border-top border-subtle">
              <button
                onClick={() => handleNavClick('login')}
                className="btn btn-outline-secondary rounded-pill w-100 py-2 fw-semibold"
              >
                Log In
              </button>

              <button
                onClick={() => handleNavClick('register')}
                className="btn btn-primary bg-gradient-accent border-0 rounded-pill w-100 py-2 fw-semibold shadow-sm"
              >
                Register
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
