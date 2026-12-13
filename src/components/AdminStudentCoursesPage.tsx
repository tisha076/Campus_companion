
import React, { useEffect, useState } from "react";
import {
  AdminStudent,
  AdminStudentEnrollment,
  searchAdminStudents,
  getAdminStudentCourses,
  removeAdminStudentEnrollment,
} from "../services/api";

const AdminStudentCoursesPage: React.FC = () => {
  const token =
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    "";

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

  const getErrorMessage = (err: any) =>
    err?.response?.data?.message ||
    err?.message ||
    "Something went wrong. Please try again.";

  const loadStudents = async (searchValue = "") => {
    if (!token) {
      setError("Please log in again.");
      return;
    }

    try {
      setLoadingStudents(true);
      setError("");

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

      const list = response?.courses || response?.enrollments || [];

      setEnrollments(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(getErrorMessage(err));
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

  const handleRemove = async (
    enrollment: AdminStudentEnrollment
  ) => {
    if (!selectedStudent) return;

    const enrollmentId = Number(enrollment.id);

    if (!Number.isFinite(enrollmentId) || enrollmentId <= 0) {
      setError("Invalid enrollment ID.");
      return;
    }

    const confirmed = window.confirm(
      `Remove ${enrollment.course_code} - ${enrollment.course_name} from ${selectedStudent.full_name}'s account?`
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

      setSuccess("Course removed successfully.");

      const response = await getAdminStudentCourses(
        selectedStudent.user_id,
        token
      );

      const list = response?.courses || response?.enrollments || [];

      setEnrollments(Array.isArray(list) ? list : []);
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
        <h2 className="fw-bold">Student Course Management</h2>
        <p className="text-muted">
          Search students and manage their individual course enrollments.
        </p>
      </div>

      {error && (
        <div className="alert alert-danger">{error}</div>
      )}

      {success && (
        <div className="alert alert-success">{success}</div>
      )}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-4">
          <h5 className="mb-3">Find a Student</h5>

          <form onSubmit={handleSearch}>
            <div className="row g-2">
              <div className="col-md-9">
                <input
                  className="form-control"
                  placeholder="Search by name, email, or student ID"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="col-md-3">
                <button
                  type="submit"
                  className="btn btn-primary w-100"
                  disabled={loadingStudents}
                >
                  {loadingStudents ? "Searching..." : "Search"}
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
              <h5 className="mb-3">
                Students ({students.length})
              </h5>

              {loadingStudents ? (
                <div className="text-center py-4">
                  <div className="spinner-border text-primary" />
                </div>
              ) : students.length === 0 ? (
                <p className="text-muted text-center py-4">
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
                      <strong>{student.full_name}</strong>
                      <small className="d-block">
                        {student.email}
                      </small>
                      <small className="d-block">
                        Student ID: {student.student_id || "N/A"}
                      </small>
                      <small className="d-block">
                        Department: {student.department || "N/A"}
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
              <h5 className="mb-3">Enrolled Courses</h5>

              {!selectedStudent ? (
                <p className="text-muted text-center py-5">
                  Select a student to view their courses.
                </p>
              ) : (
                <>
                  <div className="bg-light rounded p-3 mb-3">
                    <strong>{selectedStudent.full_name}</strong>
                    <div className="text-muted small">
                      {selectedStudent.email}
                    </div>
                  </div>

                  {loadingCourses ? (
                    <div className="text-center py-4">
                      <div className="spinner-border text-primary" />
                    </div>
                  ) : enrollments.length === 0 ? (
                    <p className="text-muted text-center py-4">
                      This student has no enrolled courses.
                    </p>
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
                                <strong>{course.course_code}</strong>
                                <small className="d-block text-muted">
                                  {course.course_name}
                                </small>
                              </td>

                              <td>{course.semester}</td>
                              <td>{course.academic_year}</td>

                              <td>
                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  type="button"
                                  disabled={removingId !== null}
                                  onClick={() => handleRemove(course)}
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
