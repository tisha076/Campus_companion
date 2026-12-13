import React, { useEffect, useState } from 'react';
import {
  getAttendanceData,
  getTeacherCourses,
  getCourseStudents,
  markCourseAttendance,
  getCourseAttendanceHistory,
  getAdminAttendanceData,
} from '../services/api';
import { UserProfile } from '../types';

interface AttendancePageProps {
  user?: (UserProfile & { role?: string }) | null;
}

interface AttendanceRecord {
  id: string;
  courseCode: string;
  courseTitle: string;
  attendedClasses: number;
  totalClasses: number;
}

interface ApiAttendanceRecord {
  course_id: number;
  course_code: string;
  course_name: string;
  status: string;
}

interface TeacherCourse {
  course_id: number;
  course_code: string;
  course_name: string;
  credit_hours?: number;
}

interface TeacherStudent {
  user_id: number;
  full_name: string;
  email: string;
  student_id: string;
}

interface TeacherHistoryRecord {
  attendance_id: number;
  user_id: number;
  full_name: string;
  student_id: string;
  course_id: number;
  class_date: string;
  status: string;
}

interface AdminAttendanceRecord {
  attendance_id: number;
  user_id: number;
  full_name: string;
  student_id: string;
  course_id: number;
  course_code: string;
  course_name: string;
  class_date: string;
  status: string;
}

interface AdminAttendanceSummary {
  totalRecords: number;
  presentCount: number;
  absentCount: number;
  attendanceRate: number;
}

type AttendanceStatus = 'Present' | 'Absent';

const getToday = (): string => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const getErrorMessage = (error: any, fallback: string): string => {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

const getToken = (): string => {
  return (
    localStorage.getItem('token') ||
    sessionStorage.getItem('token') ||
    ''
  );
};

export const AttendancePage: React.FC<AttendancePageProps> = ({ user }) => {
  const role = String(user?.role || 'student')
    .trim()
    .toLowerCase();

  const isStudent = role === 'student';
  const isTeacher = role === 'teacher';
  const isAdmin = role === 'admin';

  const token = getToken();

  // ======================================
  // STUDENT STATE
  // ======================================

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(isStudent);
  const [errorMessage, setErrorMessage] = useState('');

  const [quickHeld, setQuickHeld] = useState(24);
  const [quickAttended, setQuickAttended] = useState(20);
  const [targetPercent, setTargetPercent] = useState(75);

  // ======================================
  // TEACHER STATE
  // ======================================

  const [teacherCourses, setTeacherCourses] = useState<TeacherCourse[]>([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [classDate, setClassDate] = useState(getToday());

  const [students, setStudents] = useState<TeacherStudent[]>([]);

  const [attendance, setAttendance] = useState<
    Record<number, AttendanceStatus | ''>
  >({});

  const [history, setHistory] = useState<TeacherHistoryRecord[]>([]);

  const [teacherLoading, setTeacherLoading] = useState(false);
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [teacherError, setTeacherError] = useState('');
  const [teacherMessage, setTeacherMessage] = useState('');

  // ======================================
  // ADMIN STATE
  // ======================================

  const [adminRecords, setAdminRecords] = useState<
    AdminAttendanceRecord[]
  >([]);

  const [adminSummary, setAdminSummary] =
    useState<AdminAttendanceSummary | null>(null);

  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminSearch, setAdminSearch] = useState('');
  const [adminStatusFilter, setAdminStatusFilter] = useState('All');

  // ======================================
  // ATTENDANCE CALCULATOR
  // ======================================

  const calculateMargin = (
    attended: number,
    held: number,
    target: number
  ) => {
    if (held <= 0) {
      return { status: 'none', count: 0 };
    }

    if (target >= 100) {
      return { status: 'needed', count: 0 };
    }

    const currentPercentage = (attended / held) * 100;

    if (currentPercentage >= target) {
      const maxHeld = attended / (target / 100);
      const safeMisses = Math.floor(maxHeld - held);

      return {
        status: 'safe',
        count: Math.max(0, safeMisses),
      };
    }

    const needed = Math.ceil(
      (target * held - 100 * attended) / (100 - target)
    );

    return {
      status: 'needed',
      count: Math.max(0, needed),
    };
  };

  const quickMargin = calculateMargin(
    quickAttended,
    quickHeld,
    targetPercent
  );

  // ======================================
  // LOAD STUDENT ATTENDANCE
  // ======================================

  useEffect(() => {
    if (!isStudent) {
      setLoading(false);
      return;
    }

    let active = true;

    const fetchAttendance = async () => {
      try {
        setLoading(true);
        setErrorMessage('');

        if (!token) {
          throw new Error('Please log in again to view attendance.');
        }

        const response = await getAttendanceData(token);

        if (!response || !Array.isArray(response.attendance)) {
          throw new Error('Invalid attendance API response.');
        }

        const attendanceRows: ApiAttendanceRecord[] =
          response.attendance;

        const courseMap = new Map<string, AttendanceRecord>();

        attendanceRows.forEach((item) => {
          const courseId = String(item.course_id);

          if (!courseMap.has(courseId)) {
            courseMap.set(courseId, {
              id: courseId,
              courseCode: item.course_code || `COURSE-${courseId}`,
              courseTitle: item.course_name || 'Course',
              attendedClasses: 0,
              totalClasses: 0,
            });
          }

          const course = courseMap.get(courseId)!;

          course.totalClasses += 1;

          const status = String(item.status || '').toLowerCase();

          if (status === 'present' || status === 'late') {
            course.attendedClasses += 1;
          }
        });

        if (active) {
          setRecords(Array.from(courseMap.values()));
        }
      } catch (error: any) {
        if (active) {
          setErrorMessage(
            getErrorMessage(
              error,
              'Unable to load attendance records.'
            )
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchAttendance();

    return () => {
      active = false;
    };
  }, [isStudent, token]);

  // ======================================
  // LOAD TEACHER COURSES
  // ======================================

  useEffect(() => {
    if (!isTeacher) return;

    let active = true;

    const loadCourses = async () => {
      try {
        setTeacherLoading(true);
        setTeacherError('');

        if (!token) {
          throw new Error('Please log in again.');
        }

        const response = await getTeacherCourses(token);

        const courseList: TeacherCourse[] =
          Array.isArray(response?.courses)
            ? response.courses
            : [];

        if (active) {
          setTeacherCourses(courseList);

          if (courseList.length > 0) {
            setSelectedCourse(String(courseList[0].course_id));
          }
        }
      } catch (error: any) {
        if (active) {
          setTeacherError(
            getErrorMessage(error, 'Unable to load your courses.')
          );
        }
      } finally {
        if (active) {
          setTeacherLoading(false);
        }
      }
    };

    loadCourses();

    return () => {
      active = false;
    };
  }, [isTeacher, token]);

  // ======================================
  // LOAD TEACHER STUDENTS AND HISTORY
  // ======================================

  useEffect(() => {
    if (!isTeacher || !selectedCourse || !token) return;

    let active = true;

    const loadCourseAttendance = async () => {
      try {
        setTeacherLoading(true);
        setTeacherError('');
        setTeacherMessage('');

        const courseId = Number(selectedCourse);

        const [studentResponse, historyResponse] =
          await Promise.all([
            getCourseStudents(token, courseId),
            getCourseAttendanceHistory(token, courseId),
          ]);

        const studentList: TeacherStudent[] =
          Array.isArray(studentResponse?.students)
            ? studentResponse.students
            : [];

        const historyList: TeacherHistoryRecord[] =
          Array.isArray(historyResponse?.attendance)
            ? historyResponse.attendance
            : [];

        if (!active) return;

        setStudents(studentList);
        setHistory(historyList);

        const existingAttendance: Record<
          number,
          AttendanceStatus | ''
        > = {};

        studentList.forEach((student) => {
          existingAttendance[student.user_id] = '';
        });

        historyList.forEach((record) => {
          const savedDate = String(record.class_date).slice(0, 10);

          if (savedDate === classDate) {
            const status = String(record.status).toLowerCase();

            if (status === 'present' || status === 'absent') {
              existingAttendance[record.user_id] =
                status === 'present' ? 'Present' : 'Absent';
            }
          }
        });

        setAttendance(existingAttendance);
      } catch (error: any) {
        if (active) {
          setTeacherError(
            getErrorMessage(
              error,
              'Unable to load student attendance.'
            )
          );
        }
      } finally {
        if (active) {
          setTeacherLoading(false);
        }
      }
    };

    loadCourseAttendance();

    return () => {
      active = false;
    };
  }, [isTeacher, selectedCourse, classDate, token]);

  // ======================================
  // LOAD ADMIN ATTENDANCE
  // ======================================

  useEffect(() => {
    if (!isAdmin) return;

    let active = true;

    const loadAdminAttendance = async () => {
      try {
        setAdminLoading(true);
        setAdminError('');

        if (!token) {
          throw new Error('Please log in again.');
        }

        const response = await getAdminAttendanceData(token);

        if (!response || !Array.isArray(response.attendance)) {
          throw new Error('Invalid admin attendance response.');
        }

        if (active) {
          setAdminRecords(response.attendance);
          setAdminSummary(response.summary || null);
        }
      } catch (error: any) {
        if (active) {
          setAdminError(
            getErrorMessage(
              error,
              'Unable to load campus attendance records.'
            )
          );
        }
      } finally {
        if (active) {
          setAdminLoading(false);
        }
      }
    };

    loadAdminAttendance();

    return () => {
      active = false;
    };
  }, [isAdmin, token]);

  // ======================================
  // TEACHER ATTENDANCE ACTIONS
  // ======================================

  const updateStudentAttendance = (
    userId: number,
    status: AttendanceStatus
  ) => {
    setAttendance((previous) => ({
      ...previous,
      [userId]: status,
    }));
  };

  const markAllStudents = (status: AttendanceStatus) => {
    const updated: Record<number, AttendanceStatus> = {};

    students.forEach((student) => {
      updated[student.user_id] = status;
    });

    setAttendance(updated);
  };

  const handleSaveAttendance = async () => {
    try {
      setTeacherError('');
      setTeacherMessage('');

      if (!token) {
        throw new Error('Please log in again.');
      }

      if (!selectedCourse) {
        throw new Error('Please select a course.');
      }

      if (students.length === 0) {
        throw new Error('There are no students to mark.');
      }

      const unmarkedStudents = students.filter(
        (student) => !attendance[student.user_id]
      );

      if (unmarkedStudents.length > 0) {
        setTeacherError(
          `Please mark attendance for all students. ${unmarkedStudents.length} student(s) are still unmarked.`
        );
        return;
      }

      const attendanceRecords = students.map((student) => ({
        user_id: student.user_id,
        status: attendance[student.user_id] as AttendanceStatus,
      }));

      setSavingAttendance(true);

      await markCourseAttendance(
        Number(selectedCourse),
        classDate,
        attendanceRecords,
        token
      );

      setTeacherMessage('Attendance saved successfully!');

      const historyResponse = await getCourseAttendanceHistory(
        token,
        Number(selectedCourse)
      );

      setHistory(
        Array.isArray(historyResponse?.attendance)
          ? historyResponse.attendance
          : []
      );
    } catch (error: any) {
      setTeacherError(
        getErrorMessage(error, 'Unable to save attendance.')
      );
    } finally {
      setSavingAttendance(false);
    }
  };

  // ======================================
  // TEACHER STATISTICS
  // ======================================

  const presentCount = students.filter(
    (student) => attendance[student.user_id] === 'Present'
  ).length;

  const absentCount = students.filter(
    (student) => attendance[student.user_id] === 'Absent'
  ).length;

  const unmarkedCount =
    students.length - presentCount - absentCount;

  // ======================================
  // ADMIN STATISTICS AND FILTERING
  // ======================================

  const adminPresentCount = adminRecords.filter(
    (item) => String(item.status).toLowerCase() === 'present'
  ).length;

  const adminAbsentCount = adminRecords.filter(
    (item) => String(item.status).toLowerCase() === 'absent'
  ).length;

  const adminAttendanceRate =
    adminRecords.length > 0
      ? (adminPresentCount / adminRecords.length) * 100
      : 0;

  const filteredAdminRecords = adminRecords.filter((item) => {
    const search = adminSearch.trim().toLowerCase();

    const matchesSearch =
      !search ||
      String(item.full_name || '').toLowerCase().includes(search) ||
      String(item.student_id || '').toLowerCase().includes(search) ||
      String(item.course_code || '').toLowerCase().includes(search) ||
      String(item.course_name || '').toLowerCase().includes(search);

    const matchesStatus =
      adminStatusFilter === 'All' ||
      String(item.status).toLowerCase() ===
        adminStatusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  // ======================================
  // STUDENT STATISTICS
  // ======================================

  const totalHeld = records.reduce(
    (sum, item) => sum + item.totalClasses,
    0
  );

  const totalAttended = records.reduce(
    (sum, item) => sum + item.attendedClasses,
    0
  );

  const overallPercentage =
    totalHeld > 0 ? (totalAttended / totalHeld) * 100 : 0;

  // ======================================
  // TEACHER DASHBOARD
  // ======================================

  if (isTeacher) {
    const selectedCourseInfo = teacherCourses.find(
      (course) => String(course.course_id) === selectedCourse
    );

    return (
      <div className="container max-w-7xl py-4 py-lg-5">
        <div className="glass-card p-4 rounded-4 border mb-4">
          <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-2">
            Teacher Portal
          </span>

          <h1 className="h3 fw-extrabold text-body mb-1">
            Attendance Management
          </h1>

          <p className="text-secondary small mb-0">
            Select a course, mark students Present or Absent, and save
            attendance records.
          </p>
        </div>

        {teacherError && (
          <div className="alert alert-danger rounded-3">
            <i className="bi bi-exclamation-circle me-2"></i>
            {teacherError}
          </div>
        )}

        {teacherMessage && (
          <div className="alert alert-success rounded-3">
            <i className="bi bi-check-circle me-2"></i>
            {teacherMessage}
          </div>
        )}

        <div className="glass-card rounded-4 border p-4 mb-4">
          <h2 className="h5 fw-bold mb-3">
            <i className="bi bi-journal-bookmark text-primary me-2"></i>
            Select Course and Class Date
          </h2>

          <div className="row g-3">
            <div className="col-md-7">
              <label className="form-label fw-semibold">
                Select Course
              </label>

              <select
                className="form-select rounded-3"
                value={selectedCourse}
                onChange={(event) => {
                  setSelectedCourse(event.target.value);
                  setStudents([]);
                  setAttendance({});
                  setHistory([]);
                  setTeacherMessage('');
                  setTeacherError('');
                }}
                disabled={teacherCourses.length === 0}
              >
                {teacherCourses.length === 0 && (
                  <option value="">No courses assigned</option>
                )}

                {teacherCourses.map((course) => (
                  <option
                    key={course.course_id}
                    value={course.course_id}
                  >
                    {course.course_code} - {course.course_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-5">
              <label className="form-label fw-semibold">
                Class Date
              </label>

              <input
                type="date"
                className="form-control rounded-3"
                value={classDate}
                max={getToday()}
                onChange={(event) => {
                  setClassDate(event.target.value);
                  setTeacherMessage('');
                  setTeacherError('');
                }}
              />
            </div>
          </div>

          {selectedCourseInfo && (
            <div className="mt-3 small text-secondary">
              <i className="bi bi-book me-1"></i>
              {selectedCourseInfo.course_code} —{' '}
              {selectedCourseInfo.course_name}
            </div>
          )}
        </div>

        {teacherLoading && (
          <div className="glass-card rounded-4 border p-5 text-center mb-4">
            <div className="spinner-border text-primary mb-3"></div>
            <p className="text-secondary mb-0">
              Loading course attendance...
            </p>
          </div>
        )}

        {!teacherLoading && teacherCourses.length === 0 && (
          <div className="glass-card rounded-4 border p-5 text-center">
            <i className="bi bi-journal-x fs-1 text-secondary"></i>
            <h2 className="h5 fw-bold mt-3">No courses assigned</h2>
            <p className="text-secondary small mb-0">
              Your assigned courses will appear here.
            </p>
          </div>
        )}

        {!teacherLoading && selectedCourse && (
          <>
            <div className="row g-3 mb-4">
              <div className="col-6 col-lg-3">
                <div className="glass-card border rounded-4 p-3 h-100">
                  <div className="text-secondary small">
                    Total Students
                  </div>
                  <div className="h2 fw-bold mb-0">
                    {students.length}
                  </div>
                </div>
              </div>

              <div className="col-6 col-lg-3">
                <div className="glass-card border rounded-4 p-3 h-100">
                  <div className="text-secondary small">Present</div>
                  <div className="h2 fw-bold text-success mb-0">
                    {presentCount}
                  </div>
                </div>
              </div>

              <div className="col-6 col-lg-3">
                <div className="glass-card border rounded-4 p-3 h-100">
                  <div className="text-secondary small">Absent</div>
                  <div className="h2 fw-bold text-danger mb-0">
                    {absentCount}
                  </div>
                </div>
              </div>

              <div className="col-6 col-lg-3">
                <div className="glass-card border rounded-4 p-3 h-100">
                  <div className="text-secondary small">Not Marked</div>
                  <div className="h2 fw-bold text-warning mb-0">
                    {unmarkedCount}
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-card rounded-4 border p-3 p-md-4 mb-4">
              <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
                <div>
                  <h2 className="h5 fw-bold mb-1">
                    <i className="bi bi-people text-primary me-2"></i>
                    Student Attendance
                  </h2>

                  <p className="text-secondary small mb-0">
                    Mark each student as Present or Absent.
                  </p>
                </div>

                <div className="d-flex gap-2 flex-wrap">
                  <button
                    type="button"
                    className="btn btn-outline-success btn-sm rounded-3"
                    onClick={() => markAllStudents('Present')}
                    disabled={students.length === 0}
                  >
                    <i className="bi bi-check-all me-1"></i>
                    All Present
                  </button>

                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm rounded-3"
                    onClick={() => markAllStudents('Absent')}
                    disabled={students.length === 0}
                  >
                    <i className="bi bi-x-circle me-1"></i>
                    All Absent
                  </button>
                </div>
              </div>

              {students.length === 0 ? (
                <div className="text-center py-5">
                  <i className="bi bi-people fs-1 text-secondary"></i>
                  <h3 className="h6 fw-bold mt-3">No students found</h3>
                  <p className="text-secondary small mb-0">
                    No students are currently enrolled in this course.
                  </p>
                </div>
              ) : (
                <>
                  <div className="table-responsive">
                    <table className="table align-middle">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Student ID</th>
                          <th className="text-center">
                            Attendance Status
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {students.map((student) => {
                          const status = attendance[student.user_id];

                          return (
                            <tr key={student.user_id}>
                              <td>
                                <div className="fw-semibold">
                                  {student.full_name}
                                </div>
                                <div className="small text-secondary">
                                  {student.email}
                                </div>
                              </td>

                              <td>
                                <span className="font-monospace small">
                                  {student.student_id || '—'}
                                </span>
                              </td>

                              <td>
                                <div className="d-flex justify-content-center gap-2">
                                  <button
                                    type="button"
                                    className={`btn btn-sm rounded-3 ${
                                      status === 'Present'
                                        ? 'btn-success'
                                        : 'btn-outline-success'
                                    }`}
                                    onClick={() =>
                                      updateStudentAttendance(
                                        student.user_id,
                                        'Present'
                                      )
                                    }
                                  >
                                    <i className="bi bi-check-circle me-1"></i>
                                    Present
                                  </button>

                                  <button
                                    type="button"
                                    className={`btn btn-sm rounded-3 ${
                                      status === 'Absent'
                                        ? 'btn-danger'
                                        : 'btn-outline-danger'
                                    }`}
                                    onClick={() =>
                                      updateStudentAttendance(
                                        student.user_id,
                                        'Absent'
                                      )
                                    }
                                  >
                                    <i className="bi bi-x-circle me-1"></i>
                                    Absent
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mt-3 pt-3 border-top">
                    <div className="small text-secondary">
                      {presentCount} Present · {absentCount} Absent ·{' '}
                      {unmarkedCount} Unmarked
                    </div>

                    <button
                      type="button"
                      className="btn btn-primary rounded-3 px-4"
                      onClick={handleSaveAttendance}
                      disabled={
                        savingAttendance ||
                        students.length === 0 ||
                        unmarkedCount > 0
                      }
                    >
                      {savingAttendance ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2"></span>
                          Saving...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-cloud-check me-2"></i>
                          Save Attendance
                        </>
                      )}
                    </button>
                  </div>

                  {unmarkedCount > 0 && (
                    <div className="small text-warning mt-2">
                      Please mark all {unmarkedCount} remaining student(s)
                      before saving.
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="glass-card rounded-4 border p-3 p-md-4">
              <h2 className="h5 fw-bold mb-3">
                <i className="bi bi-clock-history text-primary me-2"></i>
                Attendance History
              </h2>

              {history.length === 0 ? (
                <p className="text-secondary small mb-0">
                  No attendance history is available for this course yet.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm align-middle">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Student</th>
                        <th>Student ID</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {[...history]
                        .sort((a, b) =>
                          String(b.class_date).localeCompare(
                            String(a.class_date)
                          )
                        )
                        .map((item) => (
                          <tr key={item.attendance_id}>
                            <td>
                              {String(item.class_date).slice(0, 10)}
                            </td>
                            <td>{item.full_name}</td>
                            <td>{item.student_id || '—'}</td>
                            <td>
                              <span
                                className={`badge rounded-pill ${
                                  String(item.status).toLowerCase() ===
                                  'present'
                                    ? 'bg-success-subtle text-success'
                                    : 'bg-danger-subtle text-danger'
                                }`}
                              >
                                {item.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    );
  }

  // ======================================
  // ADMIN DASHBOARD
  // ======================================

  if (isAdmin) {
    return (
      <div className="container max-w-7xl py-4 py-lg-5">
        <div className="glass-card p-4 rounded-4 border mb-4">
          <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-2">
            Admin Portal
          </span>

          <h1 className="h3 fw-extrabold text-body mb-1">
            Attendance Administration
          </h1>

          <p className="text-secondary small mb-0">
            Monitor attendance records and statistics across the campus.
          </p>
        </div>

        {adminError && (
          <div className="alert alert-danger rounded-3">
            <i className="bi bi-exclamation-circle me-2"></i>
            {adminError}
          </div>
        )}

        <div className="row g-3 mb-4">
          <div className="col-6 col-lg-3">
            <div className="glass-card rounded-4 border p-3 h-100">
              <div className="small text-secondary">Total Records</div>
              <div className="h2 fw-bold mb-0">
                {adminSummary?.totalRecords ?? adminRecords.length}
              </div>
            </div>
          </div>

          <div className="col-6 col-lg-3">
            <div className="glass-card rounded-4 border p-3 h-100">
              <div className="small text-secondary">Present</div>
              <div className="h2 fw-bold text-success mb-0">
                {adminSummary?.presentCount ?? adminPresentCount}
              </div>
            </div>
          </div>

          <div className="col-6 col-lg-3">
            <div className="glass-card rounded-4 border p-3 h-100">
              <div className="small text-secondary">Absent</div>
              <div className="h2 fw-bold text-danger mb-0">
                {adminSummary?.absentCount ?? adminAbsentCount}
              </div>
            </div>
          </div>

          <div className="col-6 col-lg-3">
            <div className="glass-card rounded-4 border p-3 h-100">
              <div className="small text-secondary">Attendance Rate</div>
              <div className="h2 fw-bold text-primary mb-0">
                {Number(
                  adminSummary?.attendanceRate ?? adminAttendanceRate
                ).toFixed(1)}
                %
              </div>
            </div>
          </div>
        </div>

        <div className="glass-card rounded-4 border p-3 p-md-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
            <div>
              <h2 className="h5 fw-bold mb-1">
                <i className="bi bi-table text-primary me-2"></i>
                Campus Attendance Records
              </h2>

              <p className="text-secondary small mb-0">
                Search students and courses, or filter records by attendance
                status.
              </p>
            </div>

            <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2">
              {filteredAdminRecords.length} record(s)
            </span>
          </div>

          <div className="row g-2 mb-3">
            <div className="col-md-8">
              <input
                type="search"
                className="form-control rounded-3"
                placeholder="Search by student, student ID, course code or course name..."
                value={adminSearch}
                onChange={(event) => setAdminSearch(event.target.value)}
              />
            </div>

            <div className="col-md-4">
              <select
                className="form-select rounded-3"
                value={adminStatusFilter}
                onChange={(event) =>
                  setAdminStatusFilter(event.target.value)
                }
              >
                <option value="All">All statuses</option>
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
              </select>
            </div>
          </div>

          {adminLoading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary mb-3"></div>
              <p className="text-secondary small mb-0">
                Loading campus attendance...
              </p>
            </div>
          ) : filteredAdminRecords.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-calendar-x fs-1 text-secondary"></i>
              <h3 className="h6 fw-bold mt-3">
                No attendance records found
              </h3>
              <p className="text-secondary small mb-0">
                There are no records matching your search or filter.
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Student ID</th>
                    <th>Course</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {[...filteredAdminRecords]
                    .sort((a, b) =>
                      String(b.class_date).localeCompare(
                        String(a.class_date)
                      )
                    )
                    .map((item) => (
                      <tr key={item.attendance_id}>
                        <td>
                          <div className="fw-semibold">
                            {item.full_name || '—'}
                          </div>
                          <div className="small text-secondary">
                            User #{item.user_id}
                          </div>
                        </td>

                        <td>
                          <span className="font-monospace small">
                            {item.student_id || '—'}
                          </span>
                        </td>

                        <td>
                          <div className="fw-semibold">
                            {item.course_code || `Course ${item.course_id}`}
                          </div>
                          <div className="small text-secondary">
                            {item.course_name || '—'}
                          </div>
                        </td>

                        <td>
                          {String(item.class_date || '').slice(0, 10) ||
                            '—'}
                        </td>

                        <td>
                          <span
                            className={`badge rounded-pill ${
                              String(item.status).toLowerCase() ===
                              'present'
                                ? 'bg-success-subtle text-success'
                                : 'bg-danger-subtle text-danger'
                            }`}
                          >
                            {item.status || 'Unknown'}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ======================================
  // UNKNOWN ROLE
  // ======================================

  if (!isStudent) {
    return (
      <div className="container max-w-7xl py-5">
        <div className="alert alert-warning rounded-4">
          Your account does not have a recognized attendance role.
          Please contact the administrator.
        </div>
      </div>
    );
  }

  // ======================================
  // STUDENT DASHBOARD
  // ======================================

  return (
    <div className="container max-w-7xl py-4 py-lg-5">
      <div className="glass-card p-4 rounded-4 border mb-4">
        <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1 fw-semibold mb-2 d-inline-block">
          Student Academic Tracker
        </span>

        <h1 className="h3 fw-extrabold text-body mb-1">
          My Attendance
        </h1>

        <p className="text-secondary small mb-0">
          Track your attendance and maintain university minimum attendance
          requirements.
        </p>
      </div>

      {!loading && records.length > 0 && (
        <div className="glass-card p-4 rounded-4 border mb-4">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h2 className="h6 fw-bold text-body mb-1">
                Overall Attendance Rate
              </h2>
              <p className="text-secondary small mb-0">
                Across all courses
              </p>
            </div>

            <span className="display-6 fw-bold text-primary">
              {overallPercentage.toFixed(1)}%
            </span>
          </div>
        </div>
      )}

      <div className="row g-4 mb-4">
        <div className="col-lg-8">
          <h2 className="h5 fw-extrabold text-body mb-3">
            My Course Attendance
          </h2>

          {loading && (
            <div className="glass-card p-4 rounded-4 border text-center">
              <div className="spinner-border text-primary mb-2"></div>
              <p className="text-secondary small mb-0">
                Loading attendance records...
              </p>
            </div>
          )}

          {errorMessage && (
            <div className="alert alert-danger rounded-3">
              {errorMessage}
            </div>
          )}

          {!loading && !errorMessage && records.length === 0 && (
            <div className="glass-card p-4 rounded-4 border text-center">
              <i className="bi bi-calendar-x fs-1 text-secondary"></i>
              <h3 className="h6 fw-bold mt-3">
                No attendance records yet
              </h3>
              <p className="text-secondary small mb-0">
                Your attendance records will appear here when they are added.
              </p>
            </div>
          )}

          <div className="d-flex flex-column gap-3">
            {records.map((item) => {
              const percentage =
                item.totalClasses > 0
                  ? (item.attendedClasses / item.totalClasses) * 100
                  : 0;

              const margin = calculateMargin(
                item.attendedClasses,
                item.totalClasses,
                75
              );

              const eligible = percentage >= 75;

              return (
                <div
                  key={item.id}
                  className="glass-card p-4 rounded-4 border"
                >
                  <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
                    <div>
                      <span className="badge bg-primary text-white font-monospace rounded-pill px-2 py-1 me-2">
                        {item.courseCode}
                      </span>
                      <strong className="text-body small">
                        {item.courseTitle}
                      </strong>
                    </div>

                    <span
                      className={`badge rounded-pill px-3 py-2 ${
                        eligible
                          ? 'bg-success-subtle text-success'
                          : 'bg-danger-subtle text-danger'
                      }`}
                    >
                      {percentage.toFixed(1)}% Attendance
                    </span>
                  </div>

                  <div className="row align-items-center g-3 mb-3">
                    <div className="col-6 col-sm-4">
                      <div className="small text-muted mb-1">
                        Attended Classes
                      </div>
                      <div className="fw-bold">
                        {item.attendedClasses}
                      </div>
                    </div>

                    <div className="col-6 col-sm-4">
                      <div className="small text-muted mb-1">
                        Total Classes Held
                      </div>
                      <div className="fw-bold">
                        {item.totalClasses}
                      </div>
                    </div>

                    <div className="col-12 col-sm-4">
                      <div className="small text-muted mb-1">
                        Status
                      </div>

                      <div className="fw-bold small">
                        {eligible ? (
                          <span className="text-success">
                            <i className="bi bi-check-circle-fill me-1"></i>
                            Exam Eligible
                          </span>
                        ) : (
                          <span className="text-danger">
                            <i className="bi bi-exclamation-octagon-fill me-1"></i>
                            Shortage Warning
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className="progress rounded-pill bg-body-tertiary mb-2"
                    style={{ height: '8px' }}
                  >
                    <div
                      className={`progress-bar rounded-pill ${
                        eligible ? 'bg-success' : 'bg-danger'
                      }`}
                      style={{
                        width: `${Math.min(100, percentage)}%`,
                      }}
                    ></div>
                  </div>

                  <div className="small text-secondary">
                    {margin.status === 'safe' ? (
                      <span className="text-success fw-semibold">
                        <i className="bi bi-shield-check me-1"></i>
                        You can safely miss {margin.count} more classes.
                      </span>
                    ) : (
                      <span className="text-danger fw-semibold">
                        <i className="bi bi-exclamation-triangle me-1"></i>
                        You must attend the next {margin.count} consecutive
                        classes to reach 75%.
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* QUICK CALCULATOR */}

        <div className="col-lg-4">
          <div
            className="glass-card p-4 rounded-4 border sticky-top"
            style={{ top: '90px' }}
          >
            <div className="d-flex align-items-center gap-2 mb-3">
              <i className="bi bi-calculator-fill text-primary fs-4"></i>
              <h2 className="h6 fw-extrabold text-body mb-0">
                Quick Calculator
              </h2>
            </div>

            <p className="text-secondary small mb-3">
              Test any custom course attendance scenario instantly.
            </p>

            <div className="mb-3">
              <label className="form-label small text-muted mb-1">
                Classes Attended
              </label>

              <input
                type="number"
                min="0"
                className="form-control rounded-3"
                value={quickAttended}
                onChange={(event) =>
                  setQuickAttended(
                    Math.max(0, Number(event.target.value) || 0)
                  )
                }
              />
            </div>

            <div className="mb-3">
              <label className="form-label small text-muted mb-1">
                Total Classes Held
              </label>

              <input
                type="number"
                min="1"
                className="form-control rounded-3"
                value={quickHeld}
                onChange={(event) =>
                  setQuickHeld(
                    Math.max(1, Number(event.target.value) || 1)
                  )
                }
              />
            </div>

            <div className="mb-4">
              <label className="form-label small text-muted mb-1">
                Target Threshold (%)
              </label>

              <select
                className="form-select rounded-3"
                value={targetPercent}
                onChange={(event) =>
                  setTargetPercent(Number(event.target.value))
                }
              >
                <option value={75}>75% (Standard Exam Cutoff)</option>
                <option value={80}>80% (Honors Requirement)</option>
                <option value={85}>85% (Scholarship Threshold)</option>
              </select>
            </div>

            <div className="p-3 rounded-3 bg-body-tertiary border text-center">
              <div className="small text-muted text-uppercase fw-semibold mb-1">
                Calculated Percentage
              </div>

              <div className="display-6 fw-extrabold text-primary mb-1">
                {quickHeld > 0
                  ? ((quickAttended / quickHeld) * 100).toFixed(1)
                  : '0.0'}
                %
              </div>

              {quickMargin.status === 'safe' ? (
                <span className="badge bg-success-subtle text-success rounded-pill px-3 py-1 small">
                  Safe to miss {quickMargin.count} class(es)
                </span>
              ) : (
                <span className="badge bg-danger-subtle text-danger rounded-pill px-3 py-1 small">
                  Must attend {quickMargin.count} class(es)
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendancePage;