
import React from 'react';

export const AboutPage: React.FC = () => {
  const features = [
    {
      icon: 'bi-speedometer2',
      color: 'primary',
      title: 'Role-Based Dashboards',
      description:
        'Dedicated Student, Teacher, and Admin dashboards with personalized tools, academic information, and role-based access.',
    },
    {
      icon: 'bi-journal-bookmark-fill',
      color: 'success',
      title: 'Course Management',
      description:
        'Explore course catalogs, manage course enrollment, view course information, and organize academic activities.',
    },
    {
      icon: 'bi-calendar-week',
      color: 'info',
      title: 'Class Routine',
      description:
        'View and manage class schedules to stay organized and keep track of daily academic activities.',
    },
    {
      icon: 'bi-calendar-check',
      color: 'warning',
      title: 'Attendance Management',
      description:
        'Students can monitor attendance, teachers can mark class attendance, and administrators can review campus-wide records.',
    },
    {
      icon: 'bi-calculator',
      color: 'danger',
      title: 'CGPA Calculator',
      description:
        'Calculate academic performance, organize semester results, and track CGPA progress.',
    },
    {
      icon: 'bi-clipboard-check',
      color: 'primary',
      title: 'Assignment Management',
      description:
        'Organize assignments, monitor deadlines, and track task completion status.',
    },
    {
      icon: 'bi-journal-text',
      color: 'success',
      title: 'Study Notes & Materials',
      description:
        'Create and manage personal study notes and access shared academic materials.',
    },
    {
      icon: 'bi-megaphone',
      color: 'info',
      title: 'Announcements & Events',
      description:
        'Stay updated with campus announcements, important academic notices, and university events.',
    },
    {
      icon: 'bi-chat-square-text',
      color: 'warning',
      title: 'Feedback System',
      description:
        'Submit feedback about courses, instructors, facilities, and university administration.',
    },
    {
      icon: 'bi-search',
      color: 'danger',
      title: 'Lost & Found',
      description:
        'Report lost belongings, share found items, and help reconnect students with their belongings.',
    },
    {
      icon: 'bi-person-circle',
      color: 'primary',
      title: 'Profile Management',
      description:
        'Manage personal account information and access a personalized campus experience.',
    },
    {
      icon: 'bi-shield-lock',
      color: 'success',
      title: 'Secure Authentication',
      description:
        'Role-based authentication and protected access for students, teachers, and administrators.',
    },
  ];

  const technologies = [
    {
      icon: 'bi-filetype-html',
      color: 'danger',
      name: 'HTML5',
      description: 'Semantic structure',
    },
    {
      icon: 'bi-palette',
      color: 'primary',
      name: 'CSS3',
      description: 'Custom styling',
    },
    {
      icon: 'bi-bootstrap-fill',
      color: 'primary',
      name: 'Bootstrap 5',
      description: 'Responsive design',
    },
    {
      icon: 'bi-filetype-tsx',
      color: 'info',
      name: 'TypeScript',
      description: 'Strong typing',
    },
    {
      icon: 'bi-code-slash',
      color: 'info',
      name: 'React',
      description: 'Frontend framework',
    },
    {
      icon: 'bi-lightning-charge',
      color: 'warning',
      name: 'Vite',
      description: 'Development tooling',
    },
    {
      icon: 'bi-server',
      color: 'success',
      name: 'Node.js & Express',
      description: 'Backend API',
    },
    {
      icon: 'bi-database',
      color: 'warning',
      name: 'MySQL',
      description: 'Database management',
    },
  ];

  return (
    <div className="container max-w-7xl py-4 py-lg-5">

      {/* Hero Section */}
      <div className="glass-card p-4 p-md-5 rounded-4 border mb-4 text-center">
        <div
          className="d-inline-flex align-items-center justify-content-center rounded-4 bg-gradient-accent text-white p-3 mb-3 shadow-sm"
          style={{ width: '68px', height: '68px' }}
        >
          <i className="bi bi-mortarboard-fill fs-2"></i>
        </div>

        <h1 className="display-6 fw-extrabold text-body tracking-tight mb-3">
          About Campus Companion
        </h1>

        <p
          className="text-secondary mx-auto mb-3"
          style={{ maxWidth: '760px' }}
        >
          Campus Companion is a modern, full-stack university management portal
          designed to simplify academic life. It connects students, teachers,
          and administrators through one convenient platform for academic
          management, communication, and campus activities.
        </p>

        <span className="badge rounded-pill bg-primary-subtle text-primary px-3 py-2">
          University Web Programming Final Project
        </span>
      </div>

      {/* Mission */}
      <div className="glass-card p-4 p-md-5 rounded-4 border mb-4">
        <div className="row align-items-center g-4">
          <div className="col-md-8">
            <h2 className="h4 fw-bold text-body mb-3">
              <i className="bi bi-bullseye text-primary me-2"></i>
              Our Goal
            </h2>

            <p className="text-secondary mb-0">
              Our goal is to make university life more organized, accessible,
              and efficient by bringing essential academic services together.
              Campus Companion provides dedicated tools for students, teachers,
              and administrators while supporting a more connected campus
              community.
            </p>
          </div>

          <div className="col-md-4 text-center">
            <i
              className="bi bi-mortarboard text-primary"
              style={{ fontSize: '90px' }}
            ></i>
          </div>
        </div>
      </div>

      {/* Platform Features */}
      <div className="mb-4">
        <div className="text-center mb-4">
          <h2 className="h3 fw-bold text-body">Platform Features</h2>
          <p className="text-secondary">
            Everything you need to manage your university experience.
          </p>
        </div>

        <div className="row g-4">
          {features.map((feature) => (
            <div className="col-md-6 col-lg-4" key={feature.title}>
              <div className="glass-card p-4 rounded-4 border h-100">
                <div
                  className={`p-3 rounded-3 bg-${feature.color}-subtle text-${feature.color} mb-3 d-inline-block`}
                >
                  <i className={`bi ${feature.icon} fs-4`}></i>
                </div>

                <h3 className="h5 fw-bold text-body mb-2">
                  {feature.title}
                </h3>

                <p className="text-secondary small mb-0">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Technology Stack */}
      <div className="glass-card p-4 p-md-5 rounded-4 border mb-4">
        <div className="text-center mb-4">
          <h2 className="h4 fw-extrabold text-body">
            <i className="bi bi-code-square text-primary me-2"></i>
            Technology Stack
          </h2>

          <p className="text-secondary small mb-0">
            Technologies used to develop Campus Companion.
          </p>
        </div>

        <div className="row g-3">
          {technologies.map((technology) => (
            <div className="col-6 col-md-3" key={technology.name}>
              <div className="p-3 rounded-3 bg-body-tertiary border text-center h-100">
                <i
                  className={`bi ${technology.icon} display-6 text-${technology.color} mb-2 d-block`}
                ></i>

                <strong className="d-block small text-body">
                  {technology.name}
                </strong>

                <span className="text-muted xsmall">
                  {technology.description}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Project Footer */}
      <div className="glass-card p-4 p-md-5 rounded-4 border text-center">
        <i className="bi bi-heart-fill text-danger fs-2 mb-3 d-block"></i>

        <h2 className="h4 fw-bold text-body mb-3">
          Campus Companion
        </h2>

        <p
          className="text-secondary mx-auto mb-3"
          style={{ maxWidth: '650px' }}
        >
          A connected campus experience designed to bring academic tools,
          communication, and university management into one responsive platform.
        </p>

        <div className="d-flex flex-wrap justify-content-center gap-2">
          <span className="badge bg-primary-subtle text-primary px-3 py-2">
            React & TypeScript
          </span>

          <span className="badge bg-success-subtle text-success px-3 py-2">
            Node.js & Express
          </span>

          <span className="badge bg-warning-subtle text-warning px-3 py-2">
            MySQL Database
          </span>

          <span className="badge bg-info-subtle text-info px-3 py-2">
            Responsive UI
          </span>
        </div>

        <hr className="my-4" />

        <p className="text-muted small mb-0">
          © 2026 Campus Companion. University Web Programming Final Project.
        </p>
      </div>
    </div>
  );
};

export default AboutPage;
