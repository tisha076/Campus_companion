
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

const courseColors = [
  '#6366f1',
  '#8b5cf6',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
];

const formatTime = (time: string) => {
  if (!time) return '';
  return time.slice(0, 5);
};

const formatDate = (date: string) => {
  if (!date) return '';
  return new Date(date).toLocaleDateString();
};

export const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  onNavigate,
}) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  const [attendanceRate, setAttendanceRate] = useState<number | null>(null);
  const [attendanceAttended, setAttendanceAttended] = useState(0);
  const [attendanceTotal, setAttendanceTotal] = useState(0);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [attendanceError, setAttendanceError] = useState('');

  const [selectedDay, setSelectedDay] =
    useState<'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri'>('Mon');

  const [showStudentPass, setShowStudentPass] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingAssignment, setUpdatingAssignment] = useState<string | null>(null);

  // ======================================
  // FETCH DASHBOARD AND ATTENDANCE DATA
  // ======================================
  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError('');

        const token =
          localStorage.getItem('token') ||
          sessionStorage.getItem('token');

        if (!token) {
          throw new Error('Please log in again to view your dashboard.');
        }

        const data: DashboardResponse = await getDashboardData(token);

        setCourses(
          (data.courses || []).map((course, index) => ({
            id: String(course.course_id),
            code: course.course_code,
            title: course.course_name,
            instructor: 'Not assigned',
            schedule: '',
            room: 'Not assigned',
            credits: Number(course.credit_hours || 0),
            grade: '—',
            progress: 0,
            color: courseColors[index % courseColors.length],
          }))
        );

        setAssignments(
          (data.assignments || []).map((assignment) => ({
            id: String(assignment.assignment_id),
            title: assignment.title,
            courseCode: assignment.course_code,
            dueDate: formatDate(assignment.due_date),
            dueTime: '',
            status:
              assignment.status === 'Completed'
                ? 'Completed'
                : assignment.status === 'Submitted'
                  ? 'In Progress'
                  : 'Pending',
            priority: assignment.priority,
          }))
        );

        setAnnouncements(
          (data.announcements || []).map((announcement) => ({
            id: String(announcement.announcement_id),
            title: announcement.title,
            category: announcement.category,
            date: formatDate(announcement.created_at),
            summary: announcement.summary,
            author: announcement.author,
          }))
        );

        setSchedule(
          (data.schedule || []).map((item) => ({
            id: String(item.routine_id),
            courseCode: item.course_code,
            title: item.course_name,
            time: `${formatTime(item.start_time)} - ${formatTime(item.end_time)}`,
            day: item.day_of_week,
            room: item.room,
            instructor: item.instructor,
            type: item.class_type,
          }))
        );

      } catch (err: any) {
        console.error('Dashboard error:', err);

        setError(
          err.response?.data?.message ||
          err.message ||
          'Unable to load dashboard data.'
        );
      } finally {
        setLoading(false);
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

        if (!Array.isArray(response?.attendance)) {
          throw new Error('Invalid attendance response from server.');
        }

        const attendanceRows: ApiAttendanceRecord[] = response.attendance;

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

        console.log('Dashboard attendance:', {
          total,
          attended,
          percentage: total > 0 ? (attended / total) * 100 : null,
        });

      } catch (err: any) {
        console.error('Dashboard attendance error:', err);

        setAttendanceError(
          err.response?.data?.message ||
          err.message ||
          'Unable to load attendance.'
        );

        setAttendanceRate(null);
      } finally {
        setAttendanceLoading(false);
      }
    };

    fetchDashboard();
    fetchAttendance();
  }, []);

  // ======================================
  // UPDATE ASSIGNMENT STATUS
  // ======================================
  const handleToggleAssignmentStatus = async (id: string) => {
    const token =
      localStorage.getItem('token') ||
      sessionStorage.getItem('token');

    if (!token) {
      alert('Please log in again.');
      return;
    }

    const assignment = assignments.find((item) => item.id === id);

    if (!assignment || updatingAssignment) return;

    const newStatus: 'Pending' | 'Completed' =
      assignment.status === 'Completed' ? 'Pending' : 'Completed';

    try {
      setUpdatingAssignment(id);

      await updateAssignmentStatus(id, newStatus, token);

      setAssignments((previous) =>
        previous.map((item) =>
          item.id === id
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

  // ======================================
  // SELECTED DAY SCHEDULE
  // ======================================
  const daySchedule = schedule.filter(
    (item) => item.day === selectedDay
  );

  // ======================================
  // LOADING SCREEN
  // ======================================
  if (loading) {
    return (
      <div className="container max-w-7xl py-5 text-center">
        <div className="spinner-border text-primary" role="status" />
        <p className="mt-3 text-secondary">
          Loading your dashboard...
        </p>
      </div>
    );
  }

  // ======================================
  // ERROR SCREEN
  // ======================================
  if (error) {
    return (
      <div className="container max-w-7xl py-5">
        <div className="alert alert-danger">
          <strong>Dashboard could not load.</strong>
          <p className="mb-0">{error}</p>
        </div>
      </div>
    );
  }

  // ======================================
  // DASHBOARD UI
  // ======================================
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
              <span className="text-gradient">{user.name}</span>! 🎓
            </h1>

            <p className="text-secondary small mb-0">
              {user.major} • {user.year} • Student ID: {user.studentId}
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
            <div className="text-muted small">Cumulative GPA</div>
            <div className="fs-3 fw-bold">
              {user.gpa.toFixed(2)}
            </div>
          </div>
        </div>

        <div className="col-6 col-lg-3">
          <div className="glass-card p-3 rounded-4 h-100">
            <div className="text-muted small">Active Courses</div>
            <div className="fs-3 fw-bold">{courses.length}</div>
          </div>
        </div>

        <div className="col-6 col-lg-3">
          <div className="glass-card p-3 rounded-4 h-100">
            <div className="text-muted small">Pending Tasks</div>
            <div className="fs-3 fw-bold">
              {assignments.filter((a) => a.status !== 'Completed').length}
            </div>
          </div>
        </div>

        {/* REAL ATTENDANCE RATE */}
        <div className="col-6 col-lg-3">
          <div className="glass-card p-3 rounded-4 h-100">
            <div className="text-muted small">Attendance Rate</div>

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
                  {attendanceAttended} attended out of {attendanceTotal} classes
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
            ['routine', 'Class Routine', 'calendar-week'],
            ['assignments', 'Assignments', 'check2-square'],
            ['attendance', 'Attendance Calc', 'percent'],
            ['cgpa', 'CGPA Calc', 'calculator'],
            ['notes', 'Study Notes', 'journal-text'],
            ['profile', 'Student Profile', 'person-badge'],
          ] as [PageView, string, string][]).map(([view, label, icon]) => (
            <div className="col-6 col-md-4 col-lg-2" key={view}>
              <button
                onClick={() => onNavigate?.(view)}
                className="btn btn-outline-secondary w-100 p-3 rounded-3 text-start"
              >
                <i className={`bi bi-${icon} fs-4 d-block mb-1`} />
                <span className="fw-bold small">{label}</span>
              </button>
            </div>
          ))}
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
              {(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const).map((day) => (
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
              ))}
            </div>

            {daySchedule.length > 0 ? (
              <div className="d-flex flex-column gap-3">
                {daySchedule.map((item) => (
                  <div
                    key={item.id}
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
                {courses.map((course) => (
                  <div key={course.id} className="col-12 col-md-6">
                    <div className="p-3 rounded-3 bg-body-tertiary border h-100">

                      <span
                        className="badge text-white mb-2"
                        style={{ backgroundColor: course.color }}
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
                {assignments.slice(0, 3).map((assignment) => (
                  <div
                    key={assignment.id}
                    className="p-3 rounded-3 bg-body-tertiary border"
                  >
                    <div className="d-flex align-items-center gap-2">

                      <input
                        type="checkbox"
                        checked={assignment.status === 'Completed'}
                        disabled={updatingAssignment === assignment.id}
                        onChange={() =>
                          handleToggleAssignmentStatus(assignment.id)
                        }
                      />

                      <div>
                        <div className="fw-bold small">
                          {assignment.title}
                        </div>

                        <div className="text-muted small">
                          {assignment.courseCode} • Due {assignment.dueDate}
                        </div>
                      </div>

                    </div>

                    <span className="badge bg-warning-subtle text-warning mt-2">
                      {updatingAssignment === assignment.id
                        ? 'Saving...'
                        : `${assignment.priority} Priority`}
                    </span>
                  </div>
                ))}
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
                {announcements.map((announcement) => (
                  <div
                    key={announcement.id}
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
          style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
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
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="rounded-circle mb-3"
                  style={{
                    width: 80,
                    height: 80,
                    objectFit: 'cover',
                  }}
                />

                <h3 className="h5">{user.name}</h3>
                <p>{user.major}</p>

                <strong>
                  Student ID: {user.studentId}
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
