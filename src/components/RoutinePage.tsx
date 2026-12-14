
import React, { useEffect, useMemo, useState } from 'react';
import API from '../services/api';

type Day = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';

interface RoutineItem {
  id: number;
  courseId: number;
  day: Day;
  startTime: string;
  endTime: string;
  room: string;
  instructor: string;
  type: 'Lecture' | 'Lab';
}

interface RoutineApiResponse {
  success: boolean;
  count: number;
  data: RoutineItem[];
}

export const RoutinePage: React.FC = () => {
  const [routineData, setRoutineData] = useState<RoutineItem[]>([]);
  const [selectedDay, setSelectedDay] = useState<'All' | Day>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const days: ('All' | Day)[] = [
    'All',
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
  ];

  const dayNames: Record<Day, string> = {
    Mon: 'Monday',
    Tue: 'Tuesday',
    Wed: 'Wednesday',
    Thu: 'Thursday',
    Fri: 'Friday',
  };

  // FETCH ROUTINE FROM DEPLOYED BACKEND
  const fetchRoutine = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await API.get<RoutineApiResponse>('/routine');

      const result = response.data;

      if (!result.success || !Array.isArray(result.data)) {
        throw new Error('Invalid routine data received from server.');
      }

      setRoutineData(result.data);

    } catch (err) {
      console.error('Routine fetch error:', err);

      if (axiosErrorMessage(err)) {
        setError(axiosErrorMessage(err));
      } else {
        setError('Failed to load class routine. Please try again.');
      }

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutine();
  }, []);

  // DYNAMIC SUMMARY
  const totalClasses = routineData.length;

  const lectureClasses = routineData.filter(
    (item) => item.type === 'Lecture'
  ).length;

  const labClasses = routineData.filter(
    (item) => item.type === 'Lab'
  ).length;

  // SEARCH AND DAY FILTERING
  const filteredSchedule = useMemo(() => {
    return routineData.filter((item) => {
      const matchesDay =
        selectedDay === 'All' || item.day === selectedDay;

      const search = searchTerm.toLowerCase().trim();

      const matchesSearch = [
        String(item.id),
        String(item.courseId),
        `course ${item.courseId}`,
        dayNames[item.day],
        item.room,
        item.instructor,
        item.type,
        item.startTime,
        item.endTime,
      ].some((value) =>
        value.toLowerCase().includes(search)
      );

      return matchesDay && matchesSearch;
    });
  }, [routineData, selectedDay, searchTerm]);

  return (
    <div className="container max-w-7xl py-4 py-lg-5">

      {/* HEADER */}
      <div className="glass-card p-4 rounded-4 border mb-4">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">

          <div>
            <div className="d-inline-flex align-items-center gap-2 mb-2">
              <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1 fw-semibold">
                Weekly Class Routine
              </span>

              <span className="text-muted small">
                Fall Semester 2026
              </span>
            </div>

            <h1 className="h3 fw-extrabold text-body mb-1">
              Class Schedule & Timetable
            </h1>

            <p className="text-secondary small mb-0">
              View your weekly lectures, lab sessions, rooms,
              and faculty assignments.
            </p>
          </div>

          <div className="d-flex flex-column flex-sm-row align-items-stretch align-items-sm-center gap-2">

            <input
              type="text"
              className="form-control rounded-pill px-3"
              placeholder="Search course, teacher, room..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ minWidth: '220px' }}
            />

            <button
              type="button"
              className="btn btn-outline-primary rounded-pill px-3"
              onClick={fetchRoutine}
              disabled={loading}
            >
              <i className="bi bi-arrow-clockwise me-2"></i>
              Refresh
            </button>

          </div>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="row g-3 mb-4">

        <div className="col-12 col-md-4">
          <div className="glass-card p-3 rounded-4 border">
            <div className="text-secondary small">
              Total Classes
            </div>
            <h3 className="fw-bold text-primary mb-0">
              {totalClasses}
            </h3>
          </div>
        </div>

        <div className="col-12 col-md-4">
          <div className="glass-card p-3 rounded-4 border">
            <div className="text-secondary small">
              Lecture Classes
            </div>
            <h3 className="fw-bold text-primary mb-0">
              {lectureClasses}
            </h3>
          </div>
        </div>

        <div className="col-12 col-md-4">
          <div className="glass-card p-3 rounded-4 border">
            <div className="text-secondary small">
              Lab Classes
            </div>
            <h3 className="fw-bold text-warning mb-0">
              {labClasses}
            </h3>
          </div>
        </div>

      </div>

      {/* DAY FILTER */}
      <div className="d-flex flex-wrap align-items-center gap-2 mb-4">

        {days.map((day) => (
          <button
            key={day}
            type="button"
            onClick={() => setSelectedDay(day)}
            className={`btn rounded-pill px-3 py-1 fw-semibold ${
              selectedDay === day
                ? 'btn-primary bg-gradient-accent text-white shadow-sm'
                : 'btn-outline-secondary'
            }`}
          >
            {day === 'All' ? 'Full Schedule' : day}
          </button>
        ))}

      </div>

      {/* LOADING */}
      {loading && (
        <div className="glass-card p-5 rounded-4 text-center mb-3">
          <div
            className="spinner-border text-primary mb-3"
            role="status"
          >
            <span className="visually-hidden">Loading...</span>
          </div>

          <p className="text-secondary mb-0">
            Loading class routine from database...
          </p>
        </div>
      )}

      {/* ERROR */}
      {!loading && error && (
        <div className="alert alert-danger rounded-4 d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
          <div>
            <i className="bi bi-exclamation-triangle me-2"></i>
            Failed to load routine: {error}
          </div>

          <button
            type="button"
            className="btn btn-danger rounded-pill px-3"
            onClick={fetchRoutine}
          >
            Try Again
          </button>
        </div>
      )}

      {/* ROUTINE CARDS */}
      {!loading && !error && (
        <div className="row g-3">

          {filteredSchedule.length > 0 ? (
            filteredSchedule.map((item) => (

              <div
                key={item.id}
                className="col-12 col-md-6 col-lg-4"
              >

                <div className="glass-card p-3 rounded-4 h-100 border d-flex flex-column justify-content-between">

                  <div>

                    <div className="d-flex align-items-center justify-content-between mb-3">

                      <span className="badge bg-primary text-white rounded-pill px-3 py-2 fw-bold">
                        Course ID: {item.courseId}
                      </span>

                      <span className="badge bg-info-subtle text-info border border-info-subtle rounded-pill px-3 py-2">
                        {dayNames[item.day]}
                      </span>

                    </div>

                    <h3 className="h6 fw-bold text-body mb-3">
                      Course {item.courseId}
                    </h3>

                    <div className="text-secondary small mb-2 d-flex align-items-center gap-2">
                      <i className="bi bi-clock text-primary"></i>
                      <span>Start: {item.startTime}</span>
                    </div>

                    <div className="text-secondary small mb-2 d-flex align-items-center gap-2">
                      <i className="bi bi-clock-history text-primary"></i>
                      <span>End: {item.endTime}</span>
                    </div>

                    <div className="text-secondary small mb-2 d-flex align-items-center gap-2">
                      <i className="bi bi-geo-alt text-danger"></i>
                      <span>{item.room}</span>
                    </div>

                    <div className="text-secondary small mb-3 d-flex align-items-center gap-2">
                      <i className="bi bi-person-badge text-success"></i>
                      <span>{item.instructor}</span>
                    </div>

                  </div>

                  <div className="pt-3 border-top d-flex align-items-center justify-content-between">

                    <span className="text-muted small">
                      Session Type
                    </span>

                    <span
                      className={`badge rounded-pill px-3 py-2 ${
                        item.type === 'Lecture'
                          ? 'bg-primary-subtle text-primary border border-primary-subtle'
                          : 'bg-warning-subtle text-warning border border-warning-subtle'
                      }`}
                    >
                      {item.type}
                    </span>

                  </div>

                </div>

              </div>

            ))
          ) : (

            <div className="col-12">
              <div className="glass-card p-5 rounded-4 text-center text-muted">

                <i className="bi bi-calendar-x display-4 text-secondary mb-2 d-block"></i>

                <p className="mb-0 fw-semibold">
                  No class schedule matches your search.
                </p>

              </div>
            </div>

          )}

        </div>
      )}

    </div>
  );
};

// FRIENDLY API ERROR MESSAGE
const axiosErrorMessage = (error: unknown): string => {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as {
      response?: {
        status?: number;
        data?: {
          message?: string;
        };
      };
    }).response;

    if (response?.data?.message) {
      return response.data.message;
    }

    if (response?.status) {
      return `Server error: ${response.status}`;
    }
  }

  return '';
};
