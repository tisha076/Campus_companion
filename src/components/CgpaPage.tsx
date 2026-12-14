
import React, { useEffect, useState } from 'react';
import {
  getCgpaResults,
  saveCgpaResults,
  deleteCgpaResults,
} from '../services/api';

interface CourseEntry {
  id: string;
  name: string;
  credits: number;
  grade: string;
}

interface SavedCourse {
  course_id?: number;
  course_name?: string;
  name?: string;
  credits: number;
  grade: string;
  grade_point?: number;
}

interface SavedSemester {
  semester_id: number;
  semester_name: string;
  previous_gpa: number;
  previous_credits: number;
  semester_gpa: number;
  semester_credits: number;
  cumulative_cgpa: number;
  courses: SavedCourse[];
}

const GRADE_POINTS: Record<string, number> = {
  'A+': 4.00,
  'A': 3.75,
  'A-': 3.50,
  'B+': 3.25,
  'B': 3.00,
  'B-': 2.75,
  'C+': 2.50,
  'C': 2.25,
  'D': 2.00,
  'F': 0.00,
};

const SPECIAL_GRADES = ['I', 'W', 'S', 'AB'];

const GRADE_OPTIONS = [
  ...Object.keys(GRADE_POINTS),
  ...SPECIAL_GRADES,
];

const GRADE_DETAILS = [
  { marks: '80–100', grade: 'A+', point: '4.00' },
  { marks: '75–<80', grade: 'A', point: '3.75' },
  { marks: '70–<75', grade: 'A-', point: '3.50' },
  { marks: '65–<70', grade: 'B+', point: '3.25' },
  { marks: '60–<65', grade: 'B', point: '3.00' },
  { marks: '55–<60', grade: 'B-', point: '2.75' },
  { marks: '50–<55', grade: 'C+', point: '2.50' },
  { marks: '45–<50', grade: 'C', point: '2.25' },
  { marks: '40–<45', grade: 'D', point: '2.00' },
  { marks: 'Below 40', grade: 'F', point: '0.00' },
];

const getAuthToken = (): string | null =>
  localStorage.getItem('token') ||
  sessionStorage.getItem('token');

const getSemesterList = (response: any): SavedSemester[] => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.semesters)) return response.semesters;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.results)) return response.results;
  return [];
};

const isGpaGrade = (grade: string): boolean =>
  Object.prototype.hasOwnProperty.call(GRADE_POINTS, grade);

const getGradePoint = (grade: string): number =>
  GRADE_POINTS[grade] ?? 0;

export const CgpaPage: React.FC = () => {
  const [courses, setCourses] = useState<CourseEntry[]>([
    {
      id: '1',
      name: 'Web Programming & Frameworks',
      credits: 4,
      grade: 'A',
    },
    {
      id: '2',
      name: 'Artificial Intelligence & Neural Nets',
      credits: 4,
      grade: 'A-',
    },
    {
      id: '3',
      name: 'Linear Algebra & Optimization',
      credits: 3,
      grade: 'B+',
    },
    {
      id: '4',
      name: 'Technical Communication',
      credits: 3,
      grade: 'A',
    },
  ]);

  const [semesterName, setSemesterName] = useState('');
  const [prevGpa, setPrevGpa] = useState<number>(0);
  const [prevCredits, setPrevCredits] = useState<number>(0);

  const [savedSemesters, setSavedSemesters] = useState<SavedSemester[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // LOAD SAVED RESULTS
  const loadSavedResults = async () => {
    const token = getAuthToken();

    if (!token) {
      setErrorMessage('Please log in again to access your CGPA records.');
      setIsLoading(false);
      return;
    }

    try {
      setErrorMessage('');
      const response = await getCgpaResults(token);
      setSavedSemesters(getSemesterList(response));
    } catch (error: any) {
      console.error('CGPA loading error:', error);
      setErrorMessage(
        error.response?.data?.message ||
        'Unable to load saved CGPA results.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSavedResults();
  }, []);

  // ADD COURSE
  const handleAddCourse = () => {
    setCourses((previous) => [
      ...previous,
      {
        id: Date.now().toString(),
        name: `Course ${previous.length + 1}`,
        credits: 3,
        grade: 'A',
      },
    ]);
  };

  // REMOVE COURSE
  const handleRemoveCourse = (id: string) => {
    if (courses.length <= 1) return;

    setCourses((previous) =>
      previous.filter((course) => course.id !== id)
    );
  };

  // UPDATE COURSE
  const handleUpdateCourse = (
    id: string,
    field: keyof CourseEntry,
    value: string | number
  ) => {
    setCourses((previous) =>
      previous.map((course) =>
        course.id === id
          ? { ...course, [field]: value }
          : course
      )
    );
  };

  // GPA CALCULATION
  // I, W, S and AB are excluded from GPA and attempted credits.
  // F is included in attempted credits with 0.00 grade points.

  const eligibleCourses = courses.filter((course) =>
    isGpaGrade(course.grade)
  );

  const currentSemesterCredits = eligibleCourses.reduce(
    (sum, course) => sum + course.credits,
    0
  );

  const currentSemesterPoints = eligibleCourses.reduce(
    (sum, course) =>
      sum + course.credits * getGradePoint(course.grade),
    0
  );

  const semesterGpa =
    currentSemesterCredits > 0
      ? currentSemesterPoints / currentSemesterCredits
      : 0;

  const totalCombinedCredits =
    prevCredits + currentSemesterCredits;

  const totalCombinedPoints =
    prevGpa * prevCredits + currentSemesterPoints;

  const overallCgpa =
    totalCombinedCredits > 0
      ? totalCombinedPoints / totalCombinedCredits
      : 0;

  const excludedCourses = courses.filter(
    (course) => SPECIAL_GRADES.includes(course.grade)
  ).length;

  // SAVE RESULTS
  const handleSaveResults = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    const token = getAuthToken();

    if (!token) {
      setErrorMessage('Your login session has expired. Please log in again.');
      return;
    }

    if (!semesterName.trim()) {
      setErrorMessage('Please enter a semester name.');
      return;
    }

    if (courses.length === 0) {
      setErrorMessage('Please add at least one course.');
      return;
    }

    if (
      !Number.isFinite(prevGpa) ||
      prevGpa < 0 ||
      prevGpa > 4
    ) {
      setErrorMessage('Previous GPA must be between 0 and 4.');
      return;
    }

    if (
      !Number.isInteger(prevCredits) ||
      prevCredits < 0
    ) {
      setErrorMessage('Previous attempted credits must be a non-negative whole number.');
      return;
    }

    const invalidCourse = courses.find(
      (course) =>
        !course.name.trim() ||
        !Number.isInteger(course.credits) ||
        course.credits < 1 ||
        course.credits > 6 ||
        !GRADE_OPTIONS.includes(course.grade)
    );

    if (invalidCourse) {
      setErrorMessage(
        'Each course needs a name, 1–6 credits, and a valid Metropolitan University grade.'
      );
      return;
    }

    if (currentSemesterCredits === 0) {
      setErrorMessage(
        'At least one course must have a GPA-counted grade. I, W, S and AB are excluded.'
      );
      return;
    }

    setIsSaving(true);

    try {
      await saveCgpaResults(
        {
          semesterName: semesterName.trim(),
          previousGpa: prevGpa,
          previousCredits: prevCredits,
          courses: courses.map((course) => ({
            name: course.name.trim(),
            credits: course.credits,
            grade: course.grade,
          })),
        },
        token
      );

      setSuccessMessage('Semester results saved successfully!');
      setSemesterName('');
      await loadSavedResults();
    } catch (error: any) {
      console.error('CGPA saving error:', error);
      setErrorMessage(
        error.response?.data?.message ||
        'Unable to save CGPA results. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  // DELETE SAVED SEMESTER
  const handleDeleteSemester = async (semesterId: number) => {
    const token = getAuthToken();

    if (!token) {
      setErrorMessage('Please log in again.');
      return;
    }

    if (!window.confirm('Are you sure you want to delete this semester result?')) {
      return;
    }

    setDeletingId(semesterId);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      await deleteCgpaResults(semesterId, token);

      setSavedSemesters((previous) =>
        previous.filter(
          (semester) => semester.semester_id !== semesterId
        )
      );

      setSuccessMessage('Semester result deleted successfully!');
    } catch (error: any) {
      console.error('CGPA deletion error:', error);
      setErrorMessage(
        error.response?.data?.message ||
        'Unable to delete semester result.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="container py-4 py-lg-5">

      {/* HEADER */}
      <div className="glass-card p-4 rounded-4 border mb-4">
        <span className="badge bg-primary-subtle text-primary rounded-pill px-3 py-2 mb-2">
          Metropolitan University Grading System
        </span>

        <h1 className="h3 fw-bold text-body mb-1">
          CGPA Calculator
        </h1>

        <p className="text-secondary small mb-0">
          Calculate your semester GPA and cumulative CGPA using the official Metropolitan University grading scale.
        </p>
      </div>

      {/* ALERTS */}
      {errorMessage && (
        <div className="alert alert-danger rounded-3">
          <i className="bi bi-exclamation-triangle-fill me-2" />
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="alert alert-success rounded-3">
          <i className="bi bi-check-circle-fill me-2" />
          {successMessage}
        </div>
      )}

      <div className="row g-4">

        {/* LEFT COLUMN */}
        <div className="col-lg-8">

          <div className="glass-card p-4 rounded-4 border">

            <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
              <h2 className="h5 fw-bold text-body mb-0">
                Semester Course Grades
              </h2>

              <button
                onClick={handleAddCourse}
                className="btn btn-outline-primary btn-sm rounded-pill px-3"
              >
                <i className="bi bi-plus-lg me-1" />
                Add Course
              </button>
            </div>

            {/* SEMESTER NAME */}
            <div className="mb-4">
              <label className="form-label small fw-semibold">
                Semester Name
              </label>

              <input
                type="text"
                className="form-control rounded-3"
                placeholder="Example: Spring 2026"
                value={semesterName}
                onChange={(e) => setSemesterName(e.target.value)}
              />
            </div>

            {/* COURSE TABLE */}
            <div className="table-responsive">
              <table className="table table-borderless align-middle">
                <thead>
                  <tr className="text-muted small border-bottom">
                    <th>Course Name</th>
                    <th>Credits</th>
                    <th>Grade</th>
                    <th>Points</th>
                    <th />
                  </tr>
                </thead>

                <tbody>
                  {courses.map((course) => (
                    <tr key={course.id}>
                      <td>
                        <input
                          type="text"
                          className="form-control form-control-sm rounded-3"
                          value={course.name}
                          onChange={(e) =>
                            handleUpdateCourse(
                              course.id,
                              'name',
                              e.target.value
                            )
                          }
                        />
                      </td>

                      <td>
                        <input
                          type="number"
                          className="form-control form-control-sm rounded-3"
                          value={course.credits}
                          min={1}
                          max={6}
                          onChange={(e) =>
                            handleUpdateCourse(
                              course.id,
                              'credits',
                              Math.max(
                                1,
                                Math.min(6, parseInt(e.target.value, 10) || 1)
                              )
                            )
                          }
                        />
                      </td>

                      <td>
                        <select
                          className="form-select form-select-sm rounded-3 fw-bold"
                          value={course.grade}
                          onChange={(e) =>
                            handleUpdateCourse(
                              course.id,
                              'grade',
                              e.target.value
                            )
                          }
                        >
                          {GRADE_OPTIONS.map((grade) => (
                            <option key={grade} value={grade}>
                              {grade}
                              {isGpaGrade(grade)
                                ? ` (${getGradePoint(grade).toFixed(2)})`
                                : ' (Excluded)'}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="small fw-bold text-primary">
                        {isGpaGrade(course.grade)
                          ? getGradePoint(course.grade).toFixed(2)
                          : '—'}
                      </td>

                      <td>
                        <button
                          onClick={() => handleRemoveCourse(course.id)}
                          className="btn btn-link text-danger p-0"
                          title="Remove course"
                          disabled={courses.length === 1}
                        >
                          <i className="bi bi-x-circle-fill fs-5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {excludedCourses > 0 && (
              <div className="alert alert-info small mt-3 mb-0">
                {excludedCourses} course(s) with I, W, S or AB grades are excluded from GPA calculation and attempted credits.
              </div>
            )}

            {/* SAVE */}
            <div className="mt-4">
              <button
                onClick={handleSaveResults}
                disabled={isSaving}
                className="btn btn-primary rounded-pill px-4 py-2 fw-bold"
              >
                {isSaving ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Saving Results...
                  </>
                ) : (
                  <>
                    <i className="bi bi-cloud-arrow-up-fill me-2" />
                    Save Semester Results
                  </>
                )}
              </button>
            </div>
          </div>

          {/* SAVED HISTORY */}
          <div className="glass-card p-4 rounded-4 border mt-4">

            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
              <h2 className="h5 fw-bold text-body mb-0">
                <i className="bi bi-clock-history text-primary me-2" />
                Saved Semester History
              </h2>

              <button
                onClick={loadSavedResults}
                className="btn btn-outline-primary btn-sm rounded-pill"
                disabled={isLoading}
              >
                <i className="bi bi-arrow-clockwise me-1" />
                Refresh
              </button>
            </div>

            {isLoading ? (
              <div className="text-center py-4">
                <div className="spinner-border text-primary" />
                <p className="text-secondary small mt-2">
                  Loading saved results...
                </p>
              </div>
            ) : savedSemesters.length === 0 ? (
              <div className="text-center py-4">
                <i className="bi bi-journal-x fs-1 text-secondary" />
                <p className="text-secondary mt-2 mb-0">
                  No saved semester results yet.
                </p>
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {savedSemesters.map((semester) => (
                  <div
                    key={semester.semester_id}
                    className="border rounded-3 p-3"
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                      <div>
                        <h3 className="h6 fw-bold text-body mb-1">
                          {semester.semester_name}
                        </h3>
                        <span className="text-secondary small">
                          {semester.semester_credits} GPA-counted credits
                        </span>
                      </div>

                      <button
                        onClick={() => handleDeleteSemester(semester.semester_id)}
                        disabled={deletingId === semester.semester_id}
                        className="btn btn-outline-danger btn-sm rounded-pill"
                      >
                        {deletingId === semester.semester_id ? (
                          <span className="spinner-border spinner-border-sm" />
                        ) : (
                          <>
                            <i className="bi bi-trash me-1" />
                            Delete
                          </>
                        )}
                      </button>
                    </div>

                    <div className="row g-2 mt-2">
                      <div className="col-4">
                        <div className="bg-primary-subtle text-primary rounded-3 p-2 text-center">
                          <div className="small fw-semibold">Semester GPA</div>
                          <div className="fs-5 fw-bold">
                            {Number(semester.semester_gpa).toFixed(2)}
                          </div>
                        </div>
                      </div>

                      <div className="col-4">
                        <div className="bg-body-tertiary rounded-3 p-2 text-center">
                          <div className="small text-secondary fw-semibold">
                            Cumulative CGPA
                          </div>
                          <div className="fs-5 fw-bold text-success">
                            {Number(semester.cumulative_cgpa).toFixed(2)}
                          </div>
                        </div>
                      </div>

                      <div className="col-4">
                        <div className="bg-body-tertiary rounded-3 p-2 text-center">
                          <div className="small text-secondary fw-semibold">
                            Previous GPA
                          </div>
                          <div className="fs-5 fw-bold">
                            {Number(semester.previous_gpa).toFixed(2)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {semester.courses?.length > 0 && (
                      <div className="mt-3">
                        <div className="small fw-bold mb-2">
                          Course Details
                        </div>

                        <div className="table-responsive">
                          <table className="table table-sm align-middle mb-0">
                            <thead>
                              <tr className="text-secondary small">
                                <th>Course</th>
                                <th>Credits</th>
                                <th>Grade</th>
                              </tr>
                            </thead>

                            <tbody>
                              {semester.courses.map((course, index) => (
                                <tr key={course.course_id ?? index}>
                                  <td className="small">
                                    {course.course_name ?? course.name}
                                  </td>
                                  <td className="small">{course.credits}</td>
                                  <td className="small fw-bold text-primary">
                                    {course.grade}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="col-lg-4">

          {/* GPA SUMMARY */}
          <div className="glass-card p-4 rounded-4 border mb-4">
            <h2 className="h6 fw-bold text-body mb-3">
              GPA Calculation Results
            </h2>

            <div className="p-3 rounded-3 bg-primary-subtle text-primary mb-3">
              <div className="small text-uppercase fw-semibold mb-1">
                Current Semester GPA
              </div>
              <div className="display-6 fw-bold mb-0">
                {semesterGpa.toFixed(2)}
              </div>
              <div className="small">
                {currentSemesterCredits} GPA-counted credits
              </div>
            </div>

            {/* PREVIOUS RECORD */}
            <div className="p-3 rounded-3 bg-body-tertiary border">
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small text-muted">
                    Previous CGPA
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="4"
                    className="form-control form-control-sm rounded-3"
                    value={prevGpa}
                    onChange={(e) =>
                      setPrevGpa(
                        e.target.value === '' ? 0 : Number(e.target.value)
                      )
                    }
                  />
                </div>

                <div className="col-6">
                  <label className="form-label small text-muted">
                    Previous Attempted Credits
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className="form-control form-control-sm rounded-3"
                    value={prevCredits}
                    onChange={(e) =>
                      setPrevCredits(
                        e.target.value === '' ? 0 : Number(e.target.value)
                      )
                    }
                  />
                </div>
              </div>

              <div className="pt-2 border-top d-flex justify-content-between align-items-center">
                <span className="fw-bold small">
                  Overall CGPA
                </span>
                <span className="fs-4 fw-bold text-success">
                  {overallCgpa.toFixed(2)}
                </span>
              </div>
            </div>

            <p className="text-secondary small mt-3 mb-0">
              Enter your previous CGPA and total GPA-counted attempted credits to calculate your cumulative result.
            </p>
          </div>

          {/* OFFICIAL GRADING SCALE */}
          <div className="glass-card p-3 rounded-4 border">
            <h3 className="fw-bold text-body mb-3 fs-6">
              Metropolitan University Grading Scale
            </h3>

            <div className="table-responsive">
              <table className="table table-sm align-middle mb-2">
                <thead>
                  <tr className="small text-secondary">
                    <th>Marks</th>
                    <th>Grade</th>
                    <th className="text-end">Points</th>
                  </tr>
                </thead>

                <tbody>
                  {GRADE_DETAILS.map((item) => (
                    <tr key={item.grade}>
                      <td className="small">{item.marks}</td>
                      <td className="fw-bold">{item.grade}</td>
                      <td className="text-end fw-semibold">
                        {item.point}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="small text-secondary border-top pt-2">
              <strong>Special grades:</strong> I, W, S and AB are excluded from GPA calculation.
              <br />
              <strong>F:</strong> 0.00 points and included in attempted credits.
              <br />
              <strong>D:</strong> Minimum passing grade.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
