
import React, { useEffect, useState } from "react";
import API, {
  getMyEnrollments,
  enrollInCourse,
  dropCourse,
} from "../services/api";

interface Course {
  course_id: number;
  course_code: string;
  course_name: string;
  department: string;
  credit_hours: number;
}

interface Enrollment {
  id: number;
  user_id: number;
  course_id: number;
  semester: string;
  academic_year: string;
  course_code: string;
  course_name: string;
  department: string;
  credit_hours: number;
}

const CoursesPage: React.FC = () => {
  const [studentDepartment, setStudentDepartment] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);

  const [search, setSearch] = useState("");
  const [semester, setSemester] = useState("Spring");
  const [academicYear, setAcademicYear] = useState("2026-2027");

  const [loading, setLoading] = useState(true);
  const [enrollmentLoading, setEnrollmentLoading] = useState(true);
  const [busyCourseId, setBusyCourseId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getToken = () =>
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  // ======================================
  // LOAD STUDENT DEPARTMENT
  // ======================================

  useEffect(() => {
    const fetchDepartment = async () => {
      try {
        const token = getToken();

        if (!token) {
          throw new Error("Please log in again.");
        }

        const response = await API.get("/courses/my-department", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setStudentDepartment(response.data.department || "");
      } catch (err: any) {
        console.error("Department error:", err);

        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to load your department."
        );

        setLoading(false);
      }
    };

    fetchDepartment();
  }, []);

  // ======================================
  // LOAD ALL COURSES
  // ======================================

  useEffect(() => {
    if (!studentDepartment) return;

    const fetchCourses = async () => {
      try {
        setLoading(true);
        setError("");

        const token = getToken();

        if (!token) {
          throw new Error("Please log in again.");
        }

        const response = await API.get("/courses", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            search: search.trim(),
          },
        });

        setCourses(response.data.courses || []);
      } catch (err: any) {
        console.error("Courses error:", err);

        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to load courses."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, [studentDepartment, search]);

  // ======================================
  // LOAD ENROLLMENTS
  // ======================================

  const fetchEnrollments = async () => {
    try {
      setEnrollmentLoading(true);

      const token = getToken();

      if (!token) {
        throw new Error("Please log in again.");
      }

      const response = await getMyEnrollments(token);

      setEnrollments(response.enrollments || []);
    } catch (err: any) {
      console.error("Enrollment error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load enrolled courses."
      );
    } finally {
      setEnrollmentLoading(false);
    }
  };

  useEffect(() => {
    if (studentDepartment) {
      fetchEnrollments();
    }
  }, [studentDepartment]);

  // ======================================
  // SEPARATE DEPARTMENT COURSES
  // ======================================

  const myDepartmentCourses = courses.filter(
    (course) =>
      course.department?.trim().toLowerCase() ===
      studentDepartment.trim().toLowerCase()
  );

  const otherDepartmentCourses = courses.filter(
    (course) =>
      course.department?.trim().toLowerCase() !==
      studentDepartment.trim().toLowerCase()
  );

  // ======================================
  // CHECK ENROLLMENT
  // ======================================

  const isEnrolled = (courseId: number) =>
    enrollments.some(
      (item) =>
        Number(item.course_id) === Number(courseId) &&
        item.semester === semester &&
        item.academic_year === academicYear
    );

  // ======================================
  // ENROLL IN COURSE
  // ======================================

  const handleEnroll = async (courseId: number) => {
    try {
      setBusyCourseId(courseId);
      setError("");
      setSuccess("");

      const token = getToken();

      if (!token) {
        throw new Error("Please log in again.");
      }

      if (!academicYear.trim()) {
        setError("Please enter an academic year.");
        return;
      }

      await enrollInCourse(
        {
          courseId,
          semester,
          academicYear: academicYear.trim(),
        },
        token
      );

      setSuccess("Successfully enrolled in the course!");

      await fetchEnrollments();
    } catch (err: any) {
      console.error("Enrollment error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to enroll in this course."
      );
    } finally {
      setBusyCourseId(null);
    }
  };

  // ======================================
  // DROP COURSE
  // ======================================

  const handleDrop = async (item: Enrollment) => {
    const confirmed = window.confirm(
      `Are you sure you want to drop ${item.course_code}?`
    );

    if (!confirmed) return;

    try {
      setBusyCourseId(item.course_id);
      setError("");
      setSuccess("");

      const token = getToken();

      if (!token) {
        throw new Error("Please log in again.");
      }

      await dropCourse(
        item.course_id,
        item.semester,
        item.academic_year,
        token
      );

      setSuccess(`${item.course_code} dropped successfully.`);

      await fetchEnrollments();
    } catch (err: any) {
      console.error("Drop course error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to drop course."
      );
    } finally {
      setBusyCourseId(null);
    }
  };

  // ======================================
  // COURSE CARD
  // ======================================

  const renderCourseCard = (
    course: Course,
    allowEnrollment: boolean
  ) => {
    const enrolled = isEnrolled(course.course_id);

    return (
      <div
        className="col-md-6 col-lg-4"
        key={course.course_id}
      >
        <div className="card h-100 shadow-sm">
          <div className="card-body d-flex flex-column">
            <span className="badge bg-primary mb-3 align-self-start">
              {course.department}
            </span>

            <h5 className="fw-bold">
              {course.course_name}
            </h5>

            <p className="text-muted mb-2">
              Course Code: {course.course_code}
            </p>

            <p className="mb-3">
              <strong>Credit Hours:</strong>{" "}
              {course.credit_hours}
            </p>

            <div className="mt-auto">
              {!allowEnrollment ? (
                <button
                  className="btn btn-outline-secondary w-100"
                  disabled
                >
                  <i className="bi bi-eye me-2" />
                  Browse Only
                </button>
              ) : enrolled ? (
                <button
                  className="btn btn-success w-100"
                  disabled
                >
                  <i className="bi bi-check-circle me-2" />
                  Enrolled
                </button>
              ) : (
                <button
                  className="btn btn-primary w-100"
                  disabled={
                    busyCourseId === course.course_id ||
                    !academicYear.trim()
                  }
                  onClick={() => handleEnroll(course.course_id)}
                >
                  {busyCourseId === course.course_id ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-plus-circle me-2" />
                      Enroll Now
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ======================================
  // PAGE
  // ======================================

  return (
    <div className="container py-4">

      <div className="mb-4">
        <h2 className="fw-bold">Course Catalog</h2>

        <p className="text-muted">
          Explore courses from your department and other departments.
        </p>

        {studentDepartment && (
          <span className="badge bg-primary fs-6">
            My Department: {studentDepartment}
          </span>
        )}
      </div>

      {success && (
        <div className="alert alert-success alert-dismissible fade show">
          {success}
          <button
            className="btn-close"
            onClick={() => setSuccess("")}
          />
        </div>
      )}

      {error && (
        <div className="alert alert-danger alert-dismissible fade show">
          {error}
          <button
            className="btn-close"
            onClick={() => setError("")}
          />
        </div>
      )}

      {/* ENROLLMENT SETTINGS */}

      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h5 className="fw-bold mb-3">
            Enrollment Information
          </h5>

          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label fw-semibold">
                Semester
              </label>

              <select
                className="form-select"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
              >
                <option value="Spring">Spring</option>
                <option value="Summer">Summer</option>
                <option value="Fall">Fall</option>
              </select>
            </div>

            <div className="col-md-6">
              <label className="form-label fw-semibold">
                Academic Year
              </label>

              <input
                className="form-control"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="Example: 2026-2027"
              />
            </div>
          </div>
        </div>
      </div>

      {/* SEARCH */}

      <div className="mb-4">
        <input
          type="text"
          className="form-control"
          placeholder="Search courses by name, code or department..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
          <p className="mt-2">Loading courses...</p>
        </div>
      ) : (
        <>
          {/* MY DEPARTMENT */}

          <div className="mb-5">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h4 className="fw-bold mb-1">
                  My Department Courses
                </h4>
                <p className="text-muted mb-0">
                  Available courses from {studentDepartment}
                </p>
              </div>

              <span className="badge bg-primary">
                {myDepartmentCourses.length} Courses
              </span>
            </div>

            {myDepartmentCourses.length === 0 ? (
              <div className="alert alert-info">
                No courses found in your department.
              </div>
            ) : (
              <div className="row g-3">
                {myDepartmentCourses.map((course) =>
                  renderCourseCard(course, true)
                )}
              </div>
            )}
          </div>

          {/* OTHER DEPARTMENTS */}

          <div className="mb-5 border-top pt-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h4 className="fw-bold mb-1">
                  Other Department Courses
                </h4>
                <p className="text-muted mb-0">
                  Browse courses from other departments.
                  Enrollment is restricted to your own department.
                </p>
              </div>

              <span className="badge bg-secondary">
                {otherDepartmentCourses.length} Courses
              </span>
            </div>

            {otherDepartmentCourses.length === 0 ? (
              <div className="alert alert-info">
                No other department courses available.
              </div>
            ) : (
              <div className="row g-3">
                {otherDepartmentCourses.map((course) =>
                  renderCourseCard(course, false)
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* MY ENROLLED COURSES */}

      <div className="border-top pt-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h4 className="fw-bold mb-0">
            My Enrolled Courses
          </h4>

          <span className="badge bg-success">
            {enrollments.length} Enrolled
          </span>
        </div>

        {enrollmentLoading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-primary" />
            <p className="mt-2">Loading enrollments...</p>
          </div>
        ) : enrollments.length === 0 ? (
          <div className="alert alert-info">
            You have not enrolled in any courses yet.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-bordered table-hover align-middle">
              <thead className="table-light">
                <tr>
                  <th>Course Code</th>
                  <th>Course Name</th>
                  <th>Department</th>
                  <th>Credits</th>
                  <th>Semester</th>
                  <th>Academic Year</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {enrollments.map((item) => (
                  <tr key={item.id}>
                    <td className="fw-semibold">
                      {item.course_code}
                    </td>

                    <td>{item.course_name}</td>
                    <td>{item.department}</td>
                    <td>{item.credit_hours}</td>
                    <td>{item.semester}</td>
                    <td>{item.academic_year}</td>

                    <td>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        disabled={busyCourseId === item.course_id}
                        onClick={() => handleDrop(item)}
                      >
                        {busyCourseId === item.course_id
                          ? "Processing..."
                          : "Drop Course"}
                      </button>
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
};

export default CoursesPage;
