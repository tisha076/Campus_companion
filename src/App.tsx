
import React, { useEffect, useState } from 'react';
import { PageView, UserProfile } from './types';
import { initialUserProfile } from './data/mockData';
import { getCurrentUser } from './services/api';

import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { FeaturesSection } from './components/FeaturesSection';
import { StatsSection } from './components/StatsSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { Footer } from './components/Footer';

import { LoginPage } from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import { DashboardPage } from './components/DashboardPage';
import CoursesPage from './components/CoursesPage';
import MyCoursesPage from './components/MyCoursesPage';
import { RoutinePage } from './components/RoutinePage';
import { AssignmentsPage } from './components/AssignmentsPage';
import { AttendancePage } from './components/AttendancePage';
import { CgpaPage } from './components/CgpaPage';
import { NotesPage } from './components/NotesPage';
import MaterialsPage from './components/MaterialsPage';
import { FeedbackPage } from './components/FeedbackPage';
import { LostAndFoundPage } from './components/LostAndFoundPage';
import { ProfilePage } from './components/ProfilePage';
import { AboutPage } from './components/AboutPage';
import { ContactPage } from './components/ContactPage';
import AnnouncementsPage from './components/AnnouncementsPage';
import EventsPage from './components/EventsPage';
import AdminStudentCoursesPage from './components/AdminStudentCoursesPage';

const Courses = CoursesPage as React.ComponentType<any>;
const Routine = RoutinePage as React.ComponentType<any>;
const Assignments = AssignmentsPage as React.ComponentType<any>;
const Cgpa = CgpaPage as React.ComponentType<any>;
const Notes = NotesPage as React.ComponentType<any>;
const Profile = ProfilePage as React.ComponentType<any>;
const About = AboutPage as React.ComponentType<any>;
const Contact = ContactPage as React.ComponentType<any>;

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<PageView>('landing');
  const [user, setUser] = useState<UserProfile | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('darkMode') === 'true';
  });

  // APPLY DARK MODE
  useEffect(() => {
    const theme = darkMode ? 'dark' : 'light';

    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-bs-theme', theme);

    document.body.setAttribute('data-theme', theme);
    document.body.classList.toggle('dark-mode', darkMode);

    localStorage.setItem('darkMode', String(darkMode));
  }, [darkMode]);

  // RESTORE LOGGED-IN SESSION
  useEffect(() => {
    const restoreSession = async () => {
      const token =
        localStorage.getItem('token') ||
        sessionStorage.getItem('token');

      if (!token) return;

      try {
        const response = await getCurrentUser(token);

        const account =
          response?.user ||
          response?.data?.user ||
          response?.data ||
          response;

        if (account?.full_name) {
          const restoredUser: UserProfile = {
            ...initialUserProfile,
            id: account.user_id || account.id,
            user_id: account.user_id || account.id,
            name: account.full_name,
            full_name: account.full_name,
            email: account.email || '',
            studentId: String(account.student_id || ''),
            major: account.department || '',
            department: account.department || '',
            role: account.role || 'Student',
          };

          setUser(restoredUser);
          setCurrentView('dashboard');
        }
      } catch (error) {
        console.error('Session restoration failed:', error);
      }
    };

    restoreSession();
  }, []);

  // LOGIN SUCCESS
  const handleLoginSuccess = (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
    setCurrentView('dashboard');
  };

  // REGISTRATION SUCCESS
  const handleRegisterSuccess = (registeredUser: UserProfile) => {
    setUser(registeredUser);
    setCurrentView('dashboard');
  };

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');

    setUser(null);
    setCurrentView('landing');
  };

  // NAVIGATION
  const handleNavigate = (view: PageView) => {
    console.log('NAVIGATION CLICKED:', view);

    setCurrentView(view);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const isLandingPage =
    currentView === 'landing' || currentView === 'home';

  const isAdmin =
    String(user?.role || '').trim().toLowerCase() === 'admin';

  return (
    <div className={darkMode ? 'app dark-mode' : 'app'}>
      <Navbar
        currentView={currentView}
        setCurrentView={handleNavigate}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        user={user}
        onLogout={handleLogout}
      />

      <main>
        {/* LANDING PAGE */}
        {isLandingPage && (
          <>
            <HeroSection onNavigate={handleNavigate} />
            <FeaturesSection />
            <StatsSection />
            <TestimonialsSection />
          </>
        )}

        {/* LOGIN */}
        {currentView === 'login' && (
          <LoginPage
            onLoginSuccess={handleLoginSuccess}
            onNavigate={handleNavigate}
          />
        )}

        {/* REGISTER */}
        {currentView === 'register' && (
          <RegisterPage
            onRegisterSuccess={handleRegisterSuccess}
            onNavigate={handleNavigate}
          />
        )}

        {/* DASHBOARD */}
        {currentView === 'dashboard' && user && (
          <DashboardPage
            user={user}
            onNavigate={handleNavigate}
          />
        )}

        {/* GENERAL COURSES */}
        {currentView === 'courses' && user && (
          <Courses
            user={user}
            onNavigate={handleNavigate}
          />
        )}

        {/* STUDENT ENROLLED COURSES */}
        {currentView === 'my-courses' && user && (
          <MyCoursesPage />
        )}

        {/* ROUTINE */}
        {currentView === 'routine' && user && (
          <Routine
            user={user}
            onNavigate={handleNavigate}
          />
        )}

        {/* ASSIGNMENTS */}
        {currentView === 'assignments' && user && (
          <Assignments
            user={user}
            onNavigate={handleNavigate}
          />
        )}

        {/* ATTENDANCE */}
        {currentView === 'attendance' && user && (
          <AttendancePage user={user} />
        )}

        {/* CGPA */}
        {currentView === 'cgpa' && user && (
          <Cgpa
            user={user}
            onNavigate={handleNavigate}
          />
        )}

        {/* NOTES */}
        {currentView === 'notes' && user && (
          <Notes
            user={user}
            onNavigate={handleNavigate}
          />
        )}

        {/* STUDY MATERIALS */}
        {currentView === 'materials' && user && (
          <MaterialsPage />
        )}

        {/* FEEDBACK */}
        {currentView === 'feedback' && user && (
          <FeedbackPage />
        )}

        {/* LOST AND FOUND */}
        {currentView === 'lost-and-found' && user && (
          <LostAndFoundPage />
        )}

        {/* ADMIN STUDENT COURSE MANAGEMENT */}
        {currentView === 'admin-student-courses' && user && isAdmin && (
          <AdminStudentCoursesPage />
        )}

        {/* ANNOUNCEMENTS */}
        {currentView === 'announcements' && user && (
          <AnnouncementsPage user={user} />
        )}

        {/* EVENTS */}
        {currentView === 'events' && user && (
          <EventsPage user={user} />
        )}

        {/* PROFILE */}
        {currentView === 'profile' && user && (
          <Profile
            user={user}
            onNavigate={handleNavigate}
          />
        )}

        {/* ABOUT */}
        {currentView === 'about' && <About />}

        {/* CONTACT */}
        {currentView === 'contact' && <Contact />}
        
        {/* AUTHENTICATION CHECK */}
        {!user &&
          !isLandingPage &&
          currentView !== 'login' &&
          currentView !== 'register' &&
          currentView !== 'about' &&
          currentView !== 'contact' && (
            <div className="container py-5 text-center">
              <h3>Please log in to continue.</h3>

              <button
                className="btn btn-primary rounded-pill mt-3"
                onClick={() => handleNavigate('login')}
              >
                Log In
              </button>
            </div>
          )}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
};

export default App;
