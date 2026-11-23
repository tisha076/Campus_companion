
import React, { useEffect, useState } from 'react';
import { getAttendanceData } from '../services/api';

interface AttendanceRecord {
  id: string;
  courseCode: string;
  courseTitle: string;
  attendedClasses: number;
  totalClasses: number;
}

interface ApiAttendanceRecord {
  attendance_id: number;
  user_id: number;
  course_id: number;
  course_code: string;
  course_name: string;
  class_date: string;
  status: string;
}

export const AttendancePage: React.FC = () => {
  console.log("THIS IS THE ATTENDANCE PAGE BEING RENDERED");
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [quickHeld, setQuickHeld] = useState(24);
  const [quickAttended, setQuickAttended] = useState(20);
  const [targetPercent, setTargetPercent] = useState(75);

  useEffect(() => {
    const fetchAttendance = async () => {
      console.log('ATTENDANCE PAGE LOADED');

      try {
        const token =
          localStorage.getItem('token') ||
          sessionStorage.getItem('token');

        console.log('TOKEN FOUND:', !!token);

        if (!token) {
          setErrorMessage('Please log in again to view attendance.');
          return;
        }

        const data = await getAttendanceData(token);

        console.log('ATTENDANCE API RESPONSE:', data);

        if (!data || !Array.isArray(data.attendance)) {
          throw new Error('Invalid attendance API response.');
        }

        const attendanceRows: ApiAttendanceRecord[] = data.attendance;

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

          const status = String(item.status).toLowerCase();

          if (status === 'present' || status === 'late') {
            course.attendedClasses += 1;
          }
        });

        const courseRecords = Array.from(courseMap.values());

        console.log('PROCESSED ATTENDANCE:', courseRecords);

        setRecords(courseRecords);

      } catch (error: any) {
        console.error('ATTENDANCE FETCH ERROR:', error);

        setErrorMessage(
          error.response?.data?.message ||
          error.message ||
          'Unable to load attendance records.'
        );

      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, []);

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

    const currentPct = (attended / held) * 100;

    if (currentPct >= target) {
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

  const handleUpdateRecord = (
    id: string,
    field: 'totalClasses' | 'attendedClasses',
    value: number
  ) => {
    setRecords((previous) =>
      previous.map((record) => {
        if (record.id !== id) return record;

        const updated = {
          ...record,
          [field]: Math.max(0, value),
        };

        if (updated.attendedClasses > updated.totalClasses) {
          updated.attendedClasses = updated.totalClasses;
        }

        return updated;
      })
    );
  };

  const quickMargin = calculateMargin(
    quickAttended,
    quickHeld,
    targetPercent
  );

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

  return (
    <div className="container max-w-7xl py-4 py-lg-5">

      <div className="glass-card p-4 rounded-4 border mb-4">
        <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1 fw-semibold mb-2 d-inline-block">
          Academic Eligibility Tracker
        </span>

        <h1 className="h3 fw-extrabold text-body mb-1">
          Attendance Calculator
        </h1>

        <p className="text-secondary small mb-0">
          Track your attendance and maintain university minimum attendance requirements.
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
            Enrolled Course Attendance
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

                    <span className={`badge rounded-pill px-3 py-2 ${
                      eligible
                        ? 'bg-success-subtle text-success'
                        : 'bg-danger-subtle text-danger'
                    }`}>
                      {percentage.toFixed(1)}% Attendance
                    </span>
                  </div>

                  <div className="row align-items-center g-3 mb-3">
                    <div className="col-6 col-sm-4">
                      <label className="form-label small text-muted mb-1">
                        Attended Classes
                      </label>

                      <input
                        type="number"
                        min="0"
                        className="form-control form-control-sm rounded-3"
                        value={item.attendedClasses}
                        onChange={(e) =>
                          handleUpdateRecord(
                            item.id,
                            'attendedClasses',
                            Number(e.target.value) || 0
                          )
                        }
                      />
                    </div>

                    <div className="col-6 col-sm-4">
                      <label className="form-label small text-muted mb-1">
                        Total Classes Held
                      </label>

                      <input
                        type="number"
                        min="0"
                        className="form-control form-control-sm rounded-3"
                        value={item.totalClasses}
                        onChange={(e) =>
                          handleUpdateRecord(
                            item.id,
                            'totalClasses',
                            Number(e.target.value) || 0
                          )
                        }
                      />
                    </div>

                    <div className="col-12 col-sm-4">
                      <label className="form-label small text-muted mb-1">
                        Status
                      </label>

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
                        You must attend the next {margin.count} consecutive classes to reach 75%.
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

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
                onChange={(e) =>
                  setQuickAttended(
                    Math.max(0, Number(e.target.value) || 0)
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
                onChange={(e) =>
                  setQuickHeld(
                    Math.max(1, Number(e.target.value) || 1)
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
                onChange={(e) =>
                  setTargetPercent(Number(e.target.value))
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
                  : '0.0'}%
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
