
import React, { useEffect, useState } from 'react';
import {
  UserProfile,
  Course,
  ScheduleItem,
  Assignment,
  Announcement,
  PageView,
} from '../types';

import {
  getDashboardData,
  getMyEnrollments,
  updateAssignmentStatus,
  getAttendanceData,
} from '../services/api';

interface DashboardPageProps {
  user: UserProfile;
  onNavigate?: (view: PageView) => void;
}

interface DashboardResponse {
  courses: any[];
  assignments: any[];
  announcements: any[];
  schedule: any[];
}

interface ApiAttendanceRecord {
  attendance_id: number;
  course_id: number;
  course_code: string;
  course_name: string;
  class_date: string;
  status: string;
}

interface DashboardAction {
  view: PageView;
  label: string;
  description: string;
  icon: string;
}

const courseColors = [
  '#6366f1',
  '#8b5cf6',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
];

const formatTime = (time?: string) => {
  if (!time) return '';
  return String(time).slice(0, 5);
};

const formatDate = (date?: string) => {
  if (!date) return '';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return String(date);
  }

  return parsedDate.toLocaleDateString();
};

const teacherActions: DashboardAction[] = [
  {
    view: 'courses',
    label: 'Courses',
    description: 'View and manage courses',
    icon: 'book',
  },
  {
    view: 'assignments',
    label: 'Assignments',
    description: 'Manage academic assignments',
    icon: 'clipboard-check',
  },
  {
    view: 'routine',
    label: 'Class Routine',
    description: 'View class schedules',
    icon: 'calendar-week',
  },
  {
    view: 'attendance',
    label: 'Attendance',
    description: 'Access attendance records',
    icon: 'person-check',
  },
  {
    view: 'announcements',
    label: 'Announcements',
    description: 'Share campus updates',
    icon: 'megaphone',
  },
  {
    view: 'events',
    label: 'Campus Events',
    description: 'Manage campus events',
    icon: 'calendar-event',
  },
  {
    view: 'materials',
    label: 'Study Materials',
    description: 'Access learning resources',
    icon: 'folder',
  },
  {
    view: 'feedback',
    label: 'Feedback',
    description: 'View feedback',
    icon: 'chat-square-text',
  },
];

const adminActions: DashboardAction[] = [
  {
    view: 'courses',
    label: 'Course Management',
    description: 'Access course management',
    icon: 'book',
  },
  {
    view: 'admin-student-courses',
    label: 'Student Course Management',
    description: 'Search students and manage their course enrollments',
    icon: 'people',
  },
  {
    view: 'announcements',
    label: 'Announcements',
    description: 'Manage campus announcements',
    icon: 'megaphone',
  },
  {
    view: 'events',
    label: 'Campus Events',
    description: 'Manage campus events',
    icon: 'calendar-event',
  },
  {
    view: 'assignments',
    label: 'Assignments',
    description: 'Access academic assignments',
    icon: 'clipboard-check',
  },
  {
    view: 'attendance',
    label: 'Attendance',
    description: 'Access attendance management',
    icon: 'person-check',
  },
  {
    view: 'materials',
    label: 'Study Materials',
    description: 'Access learning resources',
    icon: 'folder',
  },
  {
    view: 'feedback',
    label: 'Feedback',
    description: 'Access feedback',
    icon: 'chat-square-text',
  },
  {
    view: 'lost-and-found',
    label: 'Lost & Found',
    description: 'Manage lost and found',
    icon: 'search',
  },
  {
    view: 'profile',
    label: 'My Profile',
    description: 'View your account profile',
    icon: 'person-circle',
  },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  onNavigate,
}) => {
  const role = String(user.role || 'Student')
    .trim()
    .toLowerCase();

  const displayName = user.name || user.full_name || 'User';

  const department =
    user.major ||
    user.department ||
    'Department not specified';

  const [courses, setCourses] = useState<Course[]>([]);
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  const [attendanceRate, setAttendanceRate] =
    useState<number | null>(null);

  const [attendanceAttended, setAttendanceAttended] = useState(0);
  const [attendanceTotal, setAttendanceTotal] = useState(0);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [attendanceError, setAttendanceError] = useState('');

  const [selectedDay, setSelectedDay] =
    useState<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri'>('Mon');

  const [showStudentPass, setShowStudentPass] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [updatingAssignment, setUpdatingAssignment] =
    useState<string | null>(null);

  // FETCH STUDENT DASHBOARD DATA

  useEffect(() => {
    if (role !== 'student') {
      setLoading(false);
      setAttendanceLoading(false);
      return;
    }

    let active = true;

    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError('');

        const token =
          localStorage.getItem('token') ||
          sessionStorage.getItem('token');

        if (!token) {
          throw new Error(
            'Please log in again to view your dashboard.'
          );
        }

        // Load dashboard widgets and the student's own enrollments separately.
        // The dedicated enrollment endpoint returns { success, enrollments }.
        const [dashboardResult, enrollmentResult] = await Promise.allSettled([
          getDashboardData(token),
          getMyEnrollments(token),
        ]);

        if (!active) return;

        // Do not let a failure in the dashboard summary hide courses when
        // the dedicated enrollment request succeeds (or vice versa).
        const data: DashboardResponse =
          dashboardResult.status === 'fulfilled'
            ? dashboardResult.value
            : { courses: [], assignments: [], announcements: [], schedule: [] };

        const enrollmentResponse =
          enrollmentResult.status === 'fulfilled'
            ? enrollmentResult.value
            : null;

        const dedicatedEnrollmentRows = Array.isArray(enrollmentResponse?.enrollments)
          ? enrollmentResponse.enrollments
          : Array.isArray(enrollmentResponse?.courses)
            ? enrollmentResponse.courses
            : [];

        // The dedicated endpoint filters inactive courses. If it returns no
        // rows, use the dashboard query as a fallback so existing enrollments
        // are not hidden merely because a course was marked inactive.
        const enrollmentRows =
          dedicatedEnrollmentRows.length > 0
            ? dedicatedEnrollmentRows
            : Array.isArray(data?.courses)
              ? data.courses
              : [];

        if (
          dashboardResult.status === 'rejected' &&
          enrollmentResult.status === 'rejected'
        ) {
          throw dashboardResult.reason || enrollmentResult.reason;
        }

        setCourses(
          enrollmentRows.map((course: any, index: number) => ({
            id: String(course.course_id ?? course.id ?? index),
            code: course.course_code || course.code || '',
            title: course.course_name || course.title || 'Untitled Course',
            instructor: course.instructor || 'Not assigned',
            schedule: course.schedule || '',
            room: course.room || 'Not assigned',
            credits: Number(course.credit_hours ?? course.credits ?? 0),
            grade: course.grade || '—',
            progress: Number(course.progress || 0),
            color: courseColors[index % courseColors.length],
          }))
        );

        setAssignments(
          (data.assignments || []).map((assignment) => ({
            id: String(assignment.assignment_id ?? ''),
            title: assignment.title || 'Untitled Assignment',
            courseCode: assignment.course_code || '',
            dueDate: formatDate(assignment.due_date),
            dueTime: '',
            status:
              assignment.status === 'Completed'
                ? 'Completed'
                : assignment.status === 'Submitted'
                  ? 'In Progress'
                  : 'Pending',
            priority: assignment.priority || 'Normal',
          }))
        );

        setAnnouncements(
          (data.announcements || []).map((announcement) => ({
            id: String(announcement.announcement_id ?? ''),
            title: announcement.title || '',
            category: announcement.category || 'General',
            date: formatDate(announcement.created_at),
            summary: announcement.summary || '',
            author: announcement.author || '',
          }))
        );

        setSchedule(
          (data.schedule || []).map((item) => ({
            id: String(item.routine_id ?? ''),
            courseCode: item.course_code || '',
            title: item.course_name || '',
            time: `${formatTime(item.start_time)} - ${formatTime(item.end_time)}`,
            day: item.day_of_week || '',
            room: item.room || 'Not assigned',
            instructor: item.instructor || '',
            type: item.class_type || 'Class',
          }))
        );
      } catch (err: any) {
        console.error('Dashboard error:', err);

        if (active) {
          setError(
            err.response?.data?.message ||
            err.message ||
            'Unable to load dashboard data.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    const fetchAttendance = async () => {
      try {
        setAttendanceLoading(true);
        setAttendanceError('');

        const token =
          localStorage.getItem('token') ||
          sessionStorage.getItem('token');

        if (!token) {
          throw new Error('Please log in again.');
        }

        const response = await getAttendanceData(token);

        if (!active) return;

        if (!Array.isArray(response?.attendance)) {
          throw new Error(
            'Invalid attendance response from server.'
          );
        }

        const attendanceRows: ApiAttendanceRecord[] =
          response.attendance;

        const total = attendanceRows.length;

        const attended = attendanceRows.filter((record) => {
          const status = String(record.status).toLowerCase();

          return status === 'present' || status === 'late';
        }).length;

        setAttendanceTotal(total);
        setAttendanceAttended(attended);

        setAttendanceRate(
          total > 0 ? (attended / total) * 100 : null
        );
      } catch (err: any) {
        console.error('Dashboard attendance error:', err);

        if (active) {
          setAttendanceError(
            err.response?.data?.message ||
            err.message ||
            'Unable to load attendance.'
          );

          setAttendanceRate(null);
        }
      } finally {
        if (active) {
          setAttendanceLoading(false);
        }
      }
    };

    fetchDashboard();
    fetchAttendance();

    return () => {
      active = false;
    };
  }, [role]);

  // UPDATE ASSIGNMENT STATUS

  const handleToggleAssignmentStatus = async (id: string) => {
    const token =
      localStorage.getItem('token') ||
      sessionStorage.getItem('token');

    if (!token) {
      alert('Please log in again.');
      return;
    }

    const assignment = assignments.find(
      (item) => String(item.id) === id
    );

    if (!assignment || updatingAssignment !== null) return;

    const newStatus: 'Pending' | 'Completed' =
      assignment.status === 'Completed'
        ? 'Pending'
        : 'Completed';

    try {
      setUpdatingAssignment(id);

      await updateAssignmentStatus(id, newStatus, token);

      setAssignments((previous) =>
        previous.map((item) =>
          String(item.id) === id
            ? { ...item, status: newStatus }
            : item
        )
      );
    } catch (err: any) {
      console.error('Assignment update error:', err);

      alert(
        err.response?.data?.message ||
        'Could not update assignment status.'
      );
    } finally {
      setUpdatingAssignment(null);
    }
  };

  // SELECTED DAY SCHEDULE

  const daySchedule = schedule.filter((item) => {
    const day = String(item.day || '').trim().toLowerCase();

    return (
      day === selectedDay.toLowerCase() ||
      day.startsWith(selectedDay.toLowerCase())
    );
  });

  // LOADING SCREEN

  if (loading) {
    return (
      <div className="container max-w-7xl py-5 text-center">
        <div
          className="spinner-border text-primary"
          role="status"
        />
        <p className="mt-3 text-secondary">
          Loading your dashboard...
        </p>
      </div>
    );
  }

  // ERROR SCREEN

  if (error && role === 'student') {
    return (
      <div className="container max-w-7xl py-5">
        <div className="alert alert-danger">
          <strong>Dashboard could not load.</strong>
          <p className="mb-0">{error}</p>
        </div>
      </div>
    );
  }

  // TEACHER DASHBOARD

  if (role === 'teacher') {
    return (
      <div className="container max-w-7xl py-4 py-lg-5">
        <div className="glass-card p-4 p-md-5 rounded-4 border mb-4">
          <div className="d-flex align-items-center gap-3 mb-3">
            <div
              className="rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center"
              style={{ width: 58, height: 58 }}
            >
              <i className="bi bi-person-workspace fs-2" />
            </div>

            <div>
              <span className="badge bg-primary-subtle text-primary rounded-pill mb-2">
                Teacher Portal
              </span>

              <h1 className="h2 fw-bold text-body mb-1">
                Welcome, {displayName}!
              </h1>

              <p className="text-secondary mb-0">
                {department}
              </p>
            </div>
          </div>

          <p className="text-secondary mb-0">
            Manage your academic activities, courses, assignments,
            attendance, announcements, and campus events.
          </p>
        </div>

        <div className="glass-card p-4 rounded-4 border mb-4">
          <h2 className="h5 fw-bold mb-2">
            Teacher Workspace
          </h2>

          <p className="text-secondary small mb-0">
            Choose a section below to access the available
            academic tools.
          </p>
        </div>

        <div className="row g-3">
          {teacherActions.map((action) => (
            <div
              className="col-12 col-sm-6 col-lg-3"
              key={action.view}
            >
              <button
                type="button"
                onClick={() => onNavigate?.(action.view)}
                className="glass-card border rounded-4 p-4 h-100 w-100 text-start"
                style={{ cursor: 'pointer' }}
              >
                <div className="text-primary mb-3">
                  <i className={`bi bi-${action.icon} fs-2`} />
                </div>

                <h3 className="h6 fw-bold text-body">
                  {action.label}
                </h3>

                <p className="text-secondary small mb-3">
                  {action.description}
                </p>

                <span className="text-primary small fw-semibold">
                  Open section
                  <i className="bi bi-arrow-right ms-2" />
                </span>
              </button>
            </div>
          ))}
        </div>

        <div className="glass-card border rounded-4 p-4 mt-4">
          <div className="d-flex align-items-center gap-3">
            <i className="bi bi-info-circle text-primary fs-3" />
            <div>
              <h2 className="h6 fw-bold mb-1">
                Teacher Account
              </h2>
              <p className="text-secondary small mb-0">
                Logged in as {displayName} with Teacher access.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ADMIN DASHBOARD

  if (role === 'admin') {
    return (
      <div className="container max-w-7xl py-4 py-lg-5">
        <div className="glass-card p-4 p-md-5 rounded-4 border mb-4">
          <div className="d-flex align-items-center gap-3 mb-3">
            <div
              className="rounded-circle bg-danger-subtle text-danger d-flex align-items-center justify-content-center"
              style={{ width: 58, height: 58 }}
            >
              <i className="bi bi-shield-lock fs-2" />
            </div>

            <div>
              <span className="badge bg-danger-subtle text-danger rounded-pill mb-2">
                Administrator Portal
              </span>

              <h1 className="h2 fw-bold text-body mb-1">
                Welcome, {displayName}!
              </h1>

              <p className="text-secondary mb-0">
                {department}
              </p>
            </div>
          </div>

          <p className="text-secondary mb-0">
            Access campus management tools and oversee academic
            activities through the administration workspace.
          </p>
        </div>

        <div className="glass-card p-4 rounded-4 border mb-4">
          <h2 className="h5 fw-bold mb-2">
            Administration Workspace
          </h2>

          <p className="text-secondary small mb-0">
            Select a management section to continue.
          </p>
        </div>

        <div className="row g-3">
          {adminActions.map((action) => (
            <div
              className="col-12 col-sm-6 col-lg-3"
              key={action.view}
            >
              <button
                type="button"
                onClick={() => onNavigate?.(action.view)}
                className="glass-card border rounded-4 p-4 h-100 w-100 text-start"
                style={{ cursor: 'pointer' }}
              >
                <div className="text-danger mb-3">
                  <i className={`bi bi-${action.icon} fs-2`} />
                </div>

                <h3 className="h6 fw-bold text-body">
                  {action.label}
                </h3>

                <p className="text-secondary small mb-3">
                  {action.description}
                </p>

                <span className="text-primary small fw-semibold">
                  Open section
                  <i className="bi bi-arrow-right ms-2" />
                </span>
              </button>
            </div>
          ))}
        </div>

        <div className="glass-card border rounded-4 p-4 mt-4">
          <div className="d-flex align-items-center gap-3">
            <i className="bi bi-shield-check text-danger fs-3" />
            <div>
              <h2 className="h6 fw-bold mb-1">
                Administrator Account
              </h2>
              <p className="text-secondary small mb-0">
                Logged in as {displayName} with Admin access.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STUDENT ROLE VALIDATION

  if (role !== 'student') {
    return (
      <div className="container max-w-7xl py-5">
        <div className="alert alert-warning">
          Your account role is not recognized.
          Please contact the administrator.
        </div>
      </div>
    );
  }

  // STUDENT DASHBOARD

  return (
    <div className="container max-w-7xl py-4 py-lg-5">

      {/* WELCOME BANNER */}
      <div className="glass-card p-4 p-md-5 rounded-4 border mb-4">
        <div className="row align-items-center gy-3">
          <div className="col-md-8">
            <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-2">
              Fall Semester 2026
            </span>

            <h1 className="display-6 fw-bold text-body">
              Welcome back,{' '}
              <span className="text-gradient">
                {displayName}
              </span>! 🎓
            </h1>

            <p className="text-secondary small mb-0">
              {department} • {user.year || 'Student'} • Student ID:{' '}
              {user.studentId || user.student_id || 'Not assigned'}
            </p>
          </div>

          <div className="col-md-4 text-md-end">
            <button
              onClick={() => setShowStudentPass(true)}
              className="btn btn-primary rounded-pill px-4 py-2"
            >
              <i className="bi bi-qr-code-scan me-2" />
              Digital Student Pass
            </button>
          </div>
        </div>
      </div>

      {/* DASHBOARD STATISTICS */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <div className="glass-card p-3 rounded-4 h-100">
            <div className="text-muted small">
              Cumulative GPA
            </div>
            <div className="fs-3 fw-bold">
              {Number(user.gpa ?? 0).toFixed(2)}
            </div>
          </div>
        </div>

        <div className="col-6 col-lg-3">
          <div className="glass-card p-3 rounded-4 h-100">
            <div className="text-muted small">
              Active Courses
            </div>
            <div className="fs-3 fw-bold">
              {courses.length}
            </div>
          </div>
        </div>

        <div className="col-6 col-lg-3">
          <div className="glass-card p-3 rounded-4 h-100">
            <div className="text-muted small">
              Pending Tasks
            </div>
            <div className="fs-3 fw-bold">
              {assignments.filter(
                (assignment) => assignment.status !== 'Completed'
              ).length}
            </div>
          </div>
        </div>

        {/* ATTENDANCE RATE */}
        <div className="col-6 col-lg-3">
          <div className="glass-card p-3 rounded-4 h-100">
            <div className="text-muted small">
              Attendance Rate
            </div>

            {attendanceLoading ? (
              <div className="fs-3 fw-bold">...</div>
            ) : attendanceError ? (
              <div className="text-danger small mt-2">
                Attendance unavailable
              </div>
            ) : attendanceRate !== null ? (
              <>
                <div className="fs-3 fw-bold text-primary">
                  {attendanceRate.toFixed(1)}%
                </div>

                <div className="text-muted small">
                  {attendanceAttended} attended out of{' '}
                  {attendanceTotal} classes
                </div>
              </>
            ) : (
              <>
                <div className="fs-3 fw-bold">—</div>
                <div className="text-muted small">
                  No attendance records yet
                </div>
              </>
            )}

            <button
              onClick={() => onNavigate?.('attendance')}
              className="btn btn-link p-0 text-decoration-none small mt-2"
            >
              View attendance
            </button>
          </div>
        </div>
      </div>

      {/* QUICK NAVIGATION */}
      <div className="glass-card p-4 rounded-4 border mb-4">
        <h2 className="h6 fw-bold mb-3">
          Portal Quick Utilities
        </h2>

        <div className="row g-2">
          {([
            ['courses', 'Courses', 'book'],
            ['routine', 'Class Routine', 'calendar-week'],
            ['assignments', 'Assignments', 'check2-square'],
            ['attendance', 'Attendance Calc', 'percent'],
            ['cgpa', 'CGPA Calc', 'calculator'],
            ['notes', 'Study Notes', 'journal-text'],
            ['profile', 'Student Profile', 'person-badge'],
          ] as [PageView, string, string][]).map(
            ([view, label, icon]) => (
              <div
                className="col-6 col-md-4 col-lg-2"
                key={view}
              >
                <button
                  type="button"
                  onClick={() => onNavigate?.(view)}
                  className="btn btn-outline-secondary w-100 p-3 rounded-3 text-start"
                >
                  <i className={`bi bi-${icon} fs-4 d-block mb-1`} />
                  <span className="fw-bold small">
                    {label}
                  </span>
                </button>
              </div>
            )
          )}
        </div>
      </div>

      {/* MAIN DASHBOARD */}
      <div className="row g-4">

        {/* LEFT COLUMN */}
        <div className="col-lg-7">

          {/* CLASS SCHEDULE */}
          <div className="glass-card p-4 rounded-4 mb-4 border">
            <h2 className="h5 fw-bold mb-3">
              Class Schedule
            </h2>

            <div className="btn-group btn-group-sm mb-3">
              {(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const).map(
                (day) => (
                  <button
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`btn ${
                      selectedDay === day
                        ? 'btn-primary'
                        : 'btn-light'
                    }`}
                  >
                    {day}
                  </button>
                )
              )}
            </div>

            {daySchedule.length > 0 ? (
              <div className="d-flex flex-column gap-3">
                {daySchedule.map((item, index) => (
                  <div
                    key={String(item.id ?? index)}
                    className="p-3 rounded-3 bg-body-tertiary border"
                  >
                    <div className="fw-bold">
                      {item.courseCode} — {item.title}
                    </div>

                    <div className="text-muted small">
                      {item.time} • Room {item.room}
                    </div>

                    <div className="text-primary small">
                      {item.instructor}
                    </div>

                    <span className="badge bg-primary-subtle text-primary mt-2">
                      {item.type}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted text-center p-3">
                No scheduled classes for {selectedDay}.
              </p>
            )}
          </div>

          {/* ENROLLED COURSES */}
          <div className="glass-card p-4 rounded-4 border">
            <h2 className="h5 fw-bold mb-3">
              Enrolled Courses
            </h2>

            {courses.length === 0 ? (
              <p className="text-muted">
                No enrolled courses found.
              </p>
            ) : (
              <div className="row g-3">
                {courses.map((course, index) => (
                  <div
                    key={String(course.id ?? index)}
                    className="col-12 col-md-6"
                  >
                    <div className="p-3 rounded-3 bg-body-tertiary border h-100">
                      <span
                        className="badge text-white mb-2"
                        style={{
                          backgroundColor: course.color || '#6366f1',
                        }}
                      >
                        {course.code}
                      </span>

                      <h3 className="fs-6 fw-bold">
                        {course.title}
                      </h3>

                      <p className="text-muted small mb-1">
                        {course.credits} Credits
                      </p>

                      <p className="text-muted small mb-0">
                        Instructor: {course.instructor}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="col-lg-5">

          {/* UPCOMING ASSIGNMENTS */}
          <div className="glass-card p-4 rounded-4 border mb-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 fw-bold mb-0">
                Upcoming Assignments
              </h2>

              <button
                onClick={() => onNavigate?.('assignments')}
                className="btn btn-link p-0 text-decoration-none"
              >
                View All
              </button>
            </div>

            {assignments.length === 0 ? (
              <p className="text-muted">
                No assignments found.
              </p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {assignments.slice(0, 3).map((assignment, index) => {
                  const assignmentId =
                    assignment.id === undefined ||
                    assignment.id === null
                      ? ''
                      : String(assignment.id);

                  const isUpdating =
                    updatingAssignment === assignmentId;

                  return (
                    <div
                      key={assignmentId || `assignment-${index}`}
                      className="p-3 rounded-3 bg-body-tertiary border"
                    >
                      <div className="d-flex align-items-center gap-2">
                        <input
                          type="checkbox"
                          checked={
                            assignment.status === 'Completed'
                          }
                          disabled={
                            !assignmentId ||
                            updatingAssignment !== null
                          }
                          onChange={() => {
                            if (assignmentId) {
                              handleToggleAssignmentStatus(
                                assignmentId
                              );
                            }
                          }}
                        />

                        <div>
                          <div className="fw-bold small">
                            {assignment.title}
                          </div>

                          <div className="text-muted small">
                            {assignment.courseCode} • Due{' '}
                            {assignment.dueDate}
                          </div>
                        </div>
                      </div>

                      <span className="badge bg-warning-subtle text-warning mt-2">
                        {isUpdating
                          ? 'Saving...'
                          : `${assignment.priority || 'Normal'} Priority`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* CAMPUS ANNOUNCEMENTS */}
          <div className="glass-card p-4 rounded-4 border">
            <h2 className="h5 fw-bold mb-3">
              Campus Announcements
            </h2>

            {announcements.length === 0 ? (
              <p className="text-muted">
                No announcements available.
              </p>
            ) : (
              <div className="d-flex flex-column gap-3">
                {announcements.map((announcement, index) => (
                  <div
                    key={String(announcement.id ?? index)}
                    className="p-3 rounded-3 bg-body-tertiary border"
                  >
                    <div className="d-flex justify-content-between mb-2">
                      <span className="badge bg-primary-subtle text-primary">
                        {announcement.category}
                      </span>

                      <span className="text-muted small">
                        {announcement.date}
                      </span>
                    </div>

                    <h3 className="fs-6 fw-bold">
                      {announcement.title}
                    </h3>

                    <p className="text-secondary small">
                      {announcement.summary}
                    </p>

                    <div className="text-muted small fw-semibold">
                      {announcement.author}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* DIGITAL STUDENT PASS MODAL */}
      {showStudentPass && (
        <div
          className="modal show d-block"
          tabIndex={-1}
          style={{
            backgroundColor: 'rgba(0,0,0,0.6)',
          }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content p-4 text-center">
              <div className="modal-header border-0">
                <h5 className="modal-title">
                  Digital Student Pass
                </h5>

                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowStudentPass(false)}
                />
              </div>

              <div className="modal-body">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={displayName}
                    className="rounded-circle mb-3"
                    style={{
                      width: 80,
                      height: 80,
                      objectFit: 'cover',
                    }}
                  />
                ) : (
                  <div
                    className="rounded-circle bg-primary-subtle text-primary d-flex align-items-center justify-content-center mx-auto mb-3"
                    style={{
                      width: 80,
                      height: 80,
                      fontSize: 30,
                    }}
                  >
                    <i className="bi bi-person" />
                  </div>
                )}

                <h3 className="h5">{displayName}</h3>
                <p>{department}</p>

                <strong>
                  Student ID:{' '}
                  {user.studentId || user.student_id || 'Not assigned'}
                </strong>

                <div className="mt-3 p-4 border rounded">
                  [QR PASS]
                </div>
              </div>

              <button
                onClick={() => setShowStudentPass(false)}
                className="btn btn-secondary rounded-pill"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
