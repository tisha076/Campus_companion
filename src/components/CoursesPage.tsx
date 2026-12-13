
import React, { useEffect, useState } from "react";
import {
  searchAdminStudents,
  getAdminStudentCourses,
  removeAdminStudentEnrollment,
  type AdminStudentEnrollment,
} from "../services/api";

interface AdminStudent {
  user_id: number;
  full_name: string;
  email: string;
  student_id?: string | null;
  department?: string | null;
}

const getStoredToken = (): string => {
  return (
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    ""
  );
};

const getErrorMessage = (error: any): string => {
  return (
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
};

const AdminStudentCoursesPage: React.FC = () => {
  const token = getStoredToken();

  const [search, setSearch] = useState("");
  const [students, setStudents] = useState<AdminStudent[]>([]);
  const [selectedStudent, setSelectedStudent] =
    useState<AdminStudent | null>(null);

  const [enrollments, setEnrollments] =
    useState<AdminStudentEnrollment[]>([]);

  const [loadingStudents, setLoadingStudents] = useState(false);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadStudents = async (searchValue = "") => {
    if (!token) {
      setError("Your login session has expired. Please log in again.");
      return;
    }

    try {
      setLoadingStudents(true);
      setError("");
      setSuccess("");

      const response = await searchAdminStudents(searchValue, token);

      setStudents(
        Array.isArray(response?.students) ? response.students : []
      );
    } catch (err) {
      setError(getErrorMessage(err));
      setStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  };

  const loadStudentCourses = async (student: AdminStudent) => {
    if (!token) {
      setError("Your login session has expired. Please log in again.");
      return;
    }

    try {
      setSelectedStudent(student);
      setEnrollments([]);
      setLoadingCourses(true);
      setError("");
      setSuccess("");

      const response = await getAdminStudentCourses(
        student.user_id,
        token
      );

      const courseList =
        response?.courses ||
        response?.enrollments ||
        [];

      setEnrollments(
        Array.isArray(courseList) ? courseList : []
      );
    } catch (err) {
      setError(getErrorMessage(err));
      setEnrollments([]);
    } finally {
      setLoadingCourses(false);
    }
  };

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSelectedStudent(null);
    setEnrollments([]);
    loadStudents(search.trim());
  };

  const handleRemoveCourse = async (
    enrollment: AdminStudentEnrollment
  ) => {
    if (!selectedStudent || !token) return;

    const enrollmentId = Number(enrollment.id);

    if (!Number.isFinite(enrollmentId) || enrollmentId <= 0) {
      setError("Invalid enrollment ID.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to remove ${enrollment.course_code} - ${enrollment.course_name} from ${selectedStudent.full_name}'s account?`
    );

    if (!confirmed) return;

    try {
      setRemovingId(enrollmentId);
      setError("");
      setSuccess("");

      await removeAdminStudentEnrollment(
        selectedStudent.user_id,
        enrollmentId,
        token
      );

      setSuccess(
        `${enrollment.course_code} was successfully removed from ${selectedStudent.full_name}'s account.`
      );

      await loadStudentCourses(selectedStudent);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setRemovingId(null);
    }
  };

  useEffect(() => {
    loadStudents("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="container-fluid py-4">
      <div className="mb-4">
        <h2 className="fw-bold mb-2">Student Course Management</h2>
        <p className="text-muted mb-0">
          Search for a student, view their enrolled courses, and manage
          individual course enrollments.
        </p>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success" role="alert">
          {success}
        </div>
      )}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-4">
          <h5 className="fw-semibold mb-3">Find a Student</h5>

          <form onSubmit={handleSearch}>
            <div className="row g-2">
              <div className="col-md-9">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search by student name, email, or student ID"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              <div className="col-md-3">
                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={loadingStudents}
                >
                  {loadingStudents ? "Searching..." : "Search Students"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-semibold mb-0">Students</h5>

                <span className="badge bg-secondary">
                  {students.length}
                </span>
              </div>

              {loadingStudents ? (
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" />
                  <p className="text-muted mt-2 mb-0">
                    Loading students...
                  </p>
                </div>
              ) : students.length === 0 ? (
                <p className="text-muted text-center py-4 mb-0">
                  No students found.
                </p>
              ) : (
                <div className="list-group">
                  {students.map((student) => (
                    <button
                      key={student.user_id}
                      type="button"
                      className={`list-group-item list-group-item-action ${
                        selectedStudent?.user_id === student.user_id
                          ? "active"
                          : ""
                      }`}
                      onClick={() => loadStudentCourses(student)}
                    >
                      <div className="fw-semibold">
                        {student.full_name}
                      </div>

                      <small className="d-block">
                        {student.email}
                      </small>

                      <small className="d-block">
                        Student ID: {student.student_id || "Not provided"}
                      </small>

                      <small className="d-block">
                        Department: {student.department || "Not provided"}
                      </small>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body p-4">
              <h5 className="fw-semibold mb-3">Enrolled Courses</h5>

              {!selectedStudent ? (
                <div className="text-center text-muted py-5">
                  <h6>Select a student first</h6>
                  <p className="mb-0">
                    Their enrolled courses will appear here.
                  </p>
                </div>
              ) : (
                <>
                  <div className="bg-light rounded p-3 mb-3">
                    <h6 className="fw-bold mb-1">
                      {selectedStudent.full_name}
                    </h6>

                    <small className="text-muted">
                      {selectedStudent.email}
                    </small>
                  </div>

                  {loadingCourses ? (
                    <div className="text-center py-4">
                      <div className="spinner-border text-primary" />
                      <p className="text-muted mt-2 mb-0">
                        Loading enrolled courses...
                      </p>
                    </div>
                  ) : enrollments.length === 0 ? (
                    <div className="text-center text-muted py-5">
                      <h6>No enrolled courses</h6>
                      <p className="mb-0">
                        This student currently has no course enrollments.
                      </p>
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-hover align-middle">
                        <thead>
                          <tr>
                            <th>Course</th>
                            <th>Semester</th>
                            <th>Year</th>
                            <th>Action</th>
                          </tr>
                        </thead>

                        <tbody>
                          {enrollments.map((course) => (
                            <tr key={course.id}>
                              <td>
                                <div className="fw-semibold">
                                  {course.course_code}
                                </div>

                                <small className="text-muted">
                                  {course.course_name}
                                </small>
                              </td>

                              <td>{course.semester || "N/A"}</td>

                              <td>{course.academic_year || "N/A"}</td>

                              <td>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-danger"
                                  disabled={
                                    removingId !== null ||
                                    loadingCourses
                                  }
                                  onClick={() => handleRemoveCourse(course)}
                                >
                                  {removingId === Number(course.id)
                                    ? "Removing..."
                                    : "Remove"}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminStudentCoursesPage;
