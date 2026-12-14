
import React, { useEffect, useState } from "react";
import { getMyEnrollments } from "../services/api";

interface EnrolledCourse {
  id: number;
  course_id: number;
  course_code: string;
  course_name: string;
  department: string;
  credit_hours: number;
  semester: string;
  academic_year: string | number;
}

const MyCoursesPage: React.FC = () => {
  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadMyCourses = async () => {
      const token =
        localStorage.getItem("token") ||
        sessionStorage.getItem("token");

      if (!token) {
        setError("Your session has expired. Please log in again.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await getMyEnrollments(token);

        const enrollmentList =
          response?.enrollments ||
          response?.data?.enrollments ||
          [];

        setCourses(
          Array.isArray(enrollmentList) ? enrollmentList : []
        );
      } catch (err: any) {
        console.error("Load enrolled courses error:", err);

        setError(
          err?.response?.data?.message ||
          "Unable to load your enrolled courses. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    loadMyCourses();
  }, []);

  const totalCredits = courses.reduce(
    (total, course) => total + Number(course.credit_hours || 0),
    0
  );

  return (
    <div className="container-fluid py-4 px-3 px-md-4">
      <div className="mb-4">
        <h2 className="fw-bold">My Enrolled Courses</h2>
        <p className="text-muted">
          View all the courses you are currently enrolled in.
        </p>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="row g-3 mb-4">
          <div className="col-md-6">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body p-4">
                <div className="text-muted small mb-2">
                  Total Enrolled Courses
                </div>
                <h2 className="fw-bold text-primary mb-0">
                  {courses.length}
                </h2>
              </div>
            </div>
          </div>

          <div className="col-md-6">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body p-4">
                <div className="text-muted small mb-2">
                  Total Credit Hours
                </div>
                <h2 className="fw-bold text-success mb-0">
                  {totalCredits}
                </h2>
              </div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-5">
          <div
            className="spinner-border text-primary"
            role="status"
          />
          <p className="text-muted mt-3">
            Loading your enrolled courses...
          </p>
        </div>
      ) : !error && courses.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center py-5">
            <i className="bi bi-book display-3 text-muted" />
            <h5 className="fw-bold mt-3">
              No Enrolled Courses Yet
            </h5>
            <p className="text-muted mb-0">
              Your enrolled courses will appear here once you are
              enrolled.
            </p>
          </div>
        </div>
      ) : !error ? (
        <div className="row g-4">
          {courses.map((course) => (
            <div
              className="col-md-6 col-xl-4"
              key={course.id || course.course_id}
            >
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body p-4">
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <span className="badge bg-primary-subtle text-primary px-3 py-2">
                      {course.course_code}
                    </span>

                    <i className="bi bi-book-half fs-4 text-primary" />
                  </div>

                  <h5 className="fw-bold mb-3">
                    {course.course_name}
                  </h5>

                  <div className="small text-muted mb-2">
                    <i className="bi bi-building me-2" />
                    {course.department || "Department not specified"}
                  </div>

                  <div className="small text-muted mb-2">
                    <i className="bi bi-award me-2" />
                    {course.credit_hours} Credit Hours
                  </div>

                  <div className="small text-muted mb-2">
                    <i className="bi bi-calendar3 me-2" />
                    {course.semester}
                  </div>

                  <div className="small text-muted">
                    <i className="bi bi-calendar-check me-2" />
                    Academic Year: {course.academic_year}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export default MyCoursesPage;
