
import React, { useEffect, useState } from 'react';
import API from '../services/api';

interface Course {
  course_id: number;
  course_code: string;
  course_name: string;
  credit_hours: number;
}

interface CoursesPageProps {
  user?: any;
  onNavigate?: (view: any) => void;
}

const CoursesPage: React.FC<CoursesPageProps> = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);
        setError('');

        const token =
          localStorage.getItem('token') ||
          sessionStorage.getItem('token');

        if (!token) {
          throw new Error('Please log in again.');
        }

        const response = await API.get('/dashboard', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setCourses(response.data.courses || []);
      } catch (err: any) {
        console.error('Courses error:', err);

        setError(
          err.response?.data?.message ||
          err.message ||
          'Unable to load courses.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <p>Loading your courses...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">{error}</div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <h2 className="fw-bold mb-2">My Courses</h2>

      <p className="text-secondary mb-4">
        Your enrolled courses from the Campus Companion database.
      </p>

      <div className="row g-3">
        {courses.length === 0 ? (
          <div className="col-12">
            <div className="alert alert-info">
              You are not enrolled in any courses yet.
            </div>
          </div>
        ) : (
          courses.map((course) => (
            <div className="col-md-6 col-lg-4" key={course.course_id}>
              <div className="card h-100 shadow-sm border-0">
                <div className="card-body">
                  <span className="badge bg-primary mb-3">
                    {course.course_code}
                  </span>

                  <h5 className="card-title fw-bold">
                    {course.course_name}
                  </h5>

                  <p className="text-secondary mb-0">
                    Credit Hours: {course.credit_hours}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default CoursesPage;
