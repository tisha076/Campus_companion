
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

interface NavItem {
  view: PageView;
  label: string;
  icon: string;
}

const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  darkMode,
  setDarkMode,
  user,
  onLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const role = String(user?.role || 'student')
    .trim()
    .toLowerCase();

  const isStudent = role === 'student';
  const isTeacher = role === 'teacher';
  const isAdmin = role === 'admin';

  const displayName = user?.name || user?.full_name || 'User';
  const firstName = displayName.split(' ')[0];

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

  // ======================================
  // STUDENT NAVIGATION
  // ======================================

  const studentLinks: NavItem[] = [
    {
      view: 'my-courses',
      label: 'My Enrolled Courses',
      icon: 'bi-book-half',
    },
    {
      view: 'routine',
      label: 'Routine',
      icon: 'bi-calendar-week',
    },
    {
      view: 'assignments',
      label: 'Assignments',
      icon: 'bi-journal-check',
    },
    {
      view: 'attendance',
      label: 'Attendance',
      icon: 'bi-clipboard-check',
    },
    {
      view: 'cgpa',
      label: 'CGPA',
      icon: 'bi-calculator',
    },
    {
      view: 'notes',
      label: 'Notes',
      icon: 'bi-journal-text',
    },
    {
      view: 'materials',
      label: 'Study Materials',
      icon: 'bi-file-earmark-pdf',
    },
    {
      view: 'announcements',
      label: 'Announcements',
      icon: 'bi-megaphone',
    },
    {
      view: 'events',
      label: 'Campus Events',
      icon: 'bi-calendar-event',
    },
    {
      view: 'feedback',
      label: 'Feedback',
      icon: 'bi-chat-square-text',
    },
    {
      view: 'lost-and-found',
      label: 'Lost & Found',
      icon: 'bi-search',
    },
  ];

  // ======================================
  // TEACHER NAVIGATION
  // ======================================

  const teacherLinks: NavItem[] = [
    {
      view: 'courses',
      label: 'Courses',
      icon: 'bi-book',
    },
    {
      view: 'routine',
      label: 'Routine',
      icon: 'bi-calendar-week',
    },
    {
      view: 'assignments',
      label: 'Assignments',
      icon: 'bi-journal-check',
    },
    {
      view: 'attendance',
      label: 'Attendance',
      icon: 'bi-clipboard-check',
    },
    {
      view: 'materials',
      label: 'Study Materials',
      icon: 'bi-file-earmark-pdf',
    },
    {
      view: 'announcements',
      label: 'Announcements',
      icon: 'bi-megaphone',
    },
    {
      view: 'events',
      label: 'Campus Events',
      icon: 'bi-calendar-event',
    },
    {
      view: 'feedback',
      label: 'Feedback',
      icon: 'bi-chat-square-text',
    },
  ];

  // ======================================
  // ADMIN NAVIGATION
  // ======================================

  const adminLinks: NavItem[] = [
    {
      view: 'courses',
      label: 'Courses',
      icon: 'bi-book',
    },
    {
      view: 'admin-student-courses',
      label: 'Student Course Management',
      icon: 'bi-people',
    },
    {
      view: 'assignments',
      label: 'Assignments',
      icon: 'bi-journal-check',
    },
    {
      view: 'attendance',
      label: 'Attendance',
      icon: 'bi-clipboard-check',
    },
    {
      view: 'materials',
      label: 'Study Materials',
      icon: 'bi-file-earmark-pdf',
    },
    {
      view: 'announcements',
      label: 'Announcements',
      icon: 'bi-megaphone',
    },
    {
      view: 'events',
      label: 'Campus Events',
      icon: 'bi-calendar-event',
    },
    {
      view: 'feedback',
      label: 'Feedback',
      icon: 'bi-chat-square-text',
    },
    {
      view: 'lost-and-found',
      label: 'Lost & Found',
      icon: 'bi-search',
    },
  ];

  // ======================================
  // SELECT NAVIGATION BY ROLE
  // ======================================

  const navItems = isAdmin
    ? adminLinks
    : isTeacher
      ? teacherLinks
      : studentLinks;

  const portalLabel = isAdmin
    ? 'ADMIN PORTAL'
    : isTeacher
      ? 'TEACHER PORTAL'
      : 'STUDENT PORTAL';

  console.log('NAVBAR DEBUG:', {
    userRole: user?.role,
    normalizedRole: role,
    selectedNavigation: isAdmin
      ? 'adminLinks'
      : isTeacher
        ? 'teacherLinks'
        : 'studentLinks',
    studentCoursesIncluded: studentLinks.some(
      (item) => item.view === 'my-courses'
    ),
  });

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
              {user ? portalLabel : 'CAMPUS PORTAL'}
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

          {/* USER PROFILE */}
          {user ? (
            <div className="dropdown">
              <button
                className="btn btn-light rounded-pill border-0 d-flex align-items-center gap-2 px-3 py-1 shadow-sm glass-card"
                type="button"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={displayName}
                    className="rounded-circle"
                    style={{
                      width: '28px',
                      height: '28px',
                      objectFit: 'cover',
                    }}
                  />
                ) : (
                  <div
                    className="rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center"
                    style={{
                      width: '28px',
                      height: '28px',
                    }}
                  >
                    <i className="bi bi-person-fill"></i>
                  </div>
                )}

                <span className="fw-semibold d-none d-sm-inline small text-body">
                  {firstName}
                </span>

                <i className="bi bi-chevron-down small text-muted"></i>
              </button>

              <ul className="dropdown-menu dropdown-menu-end glass-modal shadow-lg border-0 rounded-4 p-2 mt-2">
                <li className="px-3 py-2 border-bottom border-subtle">
                  <div className="fw-bold small">
                    {displayName}
                  </div>

                  <div
                    className="text-muted xsmall"
                    style={{ fontSize: '0.75rem' }}
                  >
                    {user.email}
                  </div>

                  <span className="badge bg-primary-subtle text-primary mt-1 rounded-pill">
                    {role.charAt(0).toUpperCase() + role.slice(1)}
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

                {isStudent && (
                  <>
                    <li>
                      <button
                        className="dropdown-item rounded-3 d-flex align-items-center gap-2 py-2"
                        onClick={() => handleNavClick('my-courses')}
                      >
                        <i className="bi bi-book-half text-primary"></i>
                        My Enrolled Courses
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
                  </>
                )}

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
                    Feedback
                  </button>
                </li>

                {!isTeacher && (
                  <li>
                    <button
                      className="dropdown-item rounded-3 d-flex align-items-center gap-2 py-2"
                      onClick={() => handleNavClick('lost-and-found')}
                    >
                      <i className="bi bi-search text-primary"></i>
                      Lost & Found
                    </button>
                  </li>
                )}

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
                  currentView === 'login'
                    ? 'text-primary fw-bold'
                    : 'text-body'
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
            mobileMenuOpen
              ? 'show mt-3 p-3 rounded-4 glass-card'
              : ''
          }`}
          id="navbarNav"
        >
          <ul className="navbar-nav mx-auto align-items-lg-center gap-1 gap-lg-1 fw-medium small">

            {/* HOME */}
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

            {/* DASHBOARD */}
            {user && (
              <li className="nav-item">
                <button
                  onClick={() => handleNavClick('dashboard')}
                  className={navClass('dashboard')}
                >
                  <i className="bi bi-speedometer2 me-1"></i>
                  Dashboard
                </button>
              </li>
            )}

            {/* ROLE-SPECIFIC NAVIGATION */}
            {user &&
              navItems.map((item) => (
                <li className="nav-item" key={item.view}>
                  <button
                    onClick={() => handleNavClick(item.view)}
                    className={navClass(item.view)}
                  >
                    <i className={`bi ${item.icon} me-1`}></i>
                    {item.label}
                  </button>
                </li>
              ))}

            {/* ABOUT */}
            <li className="nav-item">
              <button
                onClick={() => handleNavClick('about')}
                className={navClass('about')}
              >
                <i className="bi bi-info-circle me-1"></i>
                About
              </button>
            </li>

            {/* CONTACT */}
            <li className="nav-item">
              <button
                onClick={() => handleNavClick('contact')}
                className={navClass('contact')}
              >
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

export { Navbar };
export default Navbar;