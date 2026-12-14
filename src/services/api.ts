
import axios from "axios";

// ======================================
// API CONFIGURATION
// ======================================

const API = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "https://campus-companion-036d.onrender.com/api",
});

const getToken = (): string =>
  localStorage.getItem("token") ||
  sessionStorage.getItem("token") ||
  "";

const authHeaders = (token?: string) => ({
  headers: {
    Authorization: `Bearer ${token || getToken()}`,
  },
});

export default API;

// ======================================
// AUTHENTICATION
// ======================================

export interface RegisterUserData {
  full_name: string;
  email: string;
  password: string;
  role: "Student" | "Teacher";
  student_id?: string;
  department?: string;
  invitation_code?: string;
}

export const registerUser = async (data: RegisterUserData) => {
  const response = await API.post("/auth/register", {
    full_name: data.full_name,
    email: data.email,
    password: data.password,
    role: data.role,
    student_id: data.student_id || null,
    department: data.department || null,
    invitation_code: data.invitation_code || null,
  });

  return response.data;
};

export const createAdminUser = async (
  data: {
    full_name: string;
    email: string;
    password: string;
    department?: string;
  },
  token: string
) => {
  const response = await API.post(
    "/auth/admin/create",
    data,
    authHeaders(token)
  );

  return response.data;
};

export const loginUser = async (
  email: string,
  password: string
) => {
  const response = await API.post("/auth/login", {
    email,
    password,
  });

  return response.data;
};

export const getCurrentUser = async (token: string) => {
  const response = await API.get(
    "/auth/me",
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// DASHBOARD
// ======================================

export const getDashboardData = async (token: string) => {
  const response = await API.get(
    "/dashboard",
    authHeaders(token)
  );

  return response.data;
};

export const updateAssignmentStatus = async (
  assignmentId: number | string,
  status: string,
  token: string
) => {
  const response = await API.patch(
    `/assignments/${assignmentId}/status`,
    { status },
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// PERSONAL ASSIGNMENTS
// ======================================

export interface PersonalAssignment {
  id: string;
  title: string;
  courseCode: string;
  dueDate: string;
  dueTime: string;
  priority: "High" | "Medium" | "Low";
  status: "Pending" | "In Progress" | "Completed";
}

export const getPersonalAssignments = async (token: string) => {
  const response = await API.get(
    "/assignments",
    authHeaders(token)
  );

  return response.data;
};

export const createPersonalAssignment = async (
  assignment: {
    title: string;
    courseCode: string;
    dueDate: string;
    dueTime: string;
    priority: "High" | "Medium" | "Low";
  },
  token: string
) => {
  const response = await API.post(
    "/assignments",
    assignment,
    authHeaders(token)
  );

  return response.data;
};

export const updatePersonalAssignmentStatus = async (
  id: string | number,
  status: "Pending" | "In Progress" | "Completed",
  token: string
) => {
  const response = await API.patch(
    `/assignments/${id}/status`,
    { status },
    authHeaders(token)
  );

  return response.data;
};

export const deletePersonalAssignment = async (
  id: string | number,
  token: string
) => {
  const response = await API.delete(
    `/assignments/${id}`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// STUDENT ATTENDANCE
// ======================================

export const getAttendanceData = async (token: string) => {
  const response = await API.get(
    "/attendance",
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// TEACHER ATTENDANCE
// ======================================

export const getTeacherCourses = async (token: string) => {
  const response = await API.get(
    "/attendance/teacher/courses",
    authHeaders(token)
  );

  return response.data;
};

export const getCourseStudents = async (
  token: string,
  courseId: number | string
) => {
  const response = await API.get(
    `/attendance/teacher/courses/${courseId}/students`,
    authHeaders(token)
  );

  return response.data;
};

export const markCourseAttendance = async (
  courseId: number | string,
  classDate: string,
  records: {
    user_id: number;
    status: "Present" | "Absent";
  }[],
  token: string
) => {
  const response = await API.post(
    "/attendance/teacher/mark",
    {
      course_id: courseId,
      class_date: classDate,
      records,
    },
    authHeaders(token)
  );

  return response.data;
};

export const getCourseAttendanceHistory = async (
  token: string,
  courseId: number | string
) => {
  const response = await API.get(
    `/attendance/teacher/courses/${courseId}/history`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// ADMIN ATTENDANCE
// ======================================

export const getAdminAttendanceData = async (token: string) => {
  const response = await API.get(
    "/attendance/admin/all",
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// CGPA
// ======================================

export const getCgpaResults = async (token: string) => {
  const response = await API.get(
    "/cgpa",
    authHeaders(token)
  );

  return response.data;
};

export const saveCgpaResults = async (
  data: {
    semesterName: string;
    previousGpa: number;
    previousCredits: number;
    courses: {
      name: string;
      credits: number;
      grade: string;
    }[];
  },
  token: string
) => {
  const response = await API.post(
    "/cgpa",
    data,
    authHeaders(token)
  );

  return response.data;
};

export const deleteCgpaResults = async (
  semesterId: number | string,
  token: string
) => {
  const response = await API.delete(
    `/cgpa/${semesterId}`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// STUDY NOTES
// ======================================

export const getStudyNotes = async (token: string) => {
  const response = await API.get(
    "/notes",
    authHeaders(token)
  );

  return response.data;
};

export const createStudyNote = async (
  note: {
    title: string;
    courseCode: string;
    category: "Lecture Note" | "Exam Prep" | "Project" | "General";
    content: string;
  },
  token: string
) => {
  const response = await API.post(
    "/notes",
    note,
    authHeaders(token)
  );

  return response.data;
};

export const deleteStudyNote = async (
  noteId: number | string,
  token: string
) => {
  const response = await API.delete(
    `/notes/${noteId}`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// ANNOUNCEMENTS
// ======================================

export const getAnnouncements = async (token: string) => {
  const response = await API.get(
    "/announcements",
    authHeaders(token)
  );

  return response.data;
};

export const createAnnouncement = async (
  data: any,
  token: string = getToken()
) => {
  const response = await API.post(
    "/announcements",
    data,
    authHeaders(token)
  );

  return response.data;
};

export const updateAnnouncement = async (
  id: number | string,
  data: any,
  token: string = getToken()
) => {
  const response = await API.put(
    `/announcements/${id}`,
    data,
    authHeaders(token)
  );

  return response.data;
};

export const deleteAnnouncement = async (
  id: number | string,
  token: string = getToken()
) => {
  const response = await API.delete(
    `/announcements/${id}`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// CAMPUS EVENTS
// ======================================

export interface CampusEvent {
  id?: number | string;
  event_id?: number | string;
  title: string;
  description: string;
  event_date: string;
  location: string;
  organizer: string;
  [key: string]: any;
}

export type CreateCampusEvent = Omit<
  CampusEvent,
  "id" | "event_id"
>;

export const getCampusEvents = async (token: string) => {
  const response = await API.get(
    "/events",
    authHeaders(token)
  );

  return response.data;
};

export const createCampusEvent = async (
  event: CreateCampusEvent,
  token: string
) => {
  const response = await API.post(
    "/events",
    event,
    authHeaders(token)
  );

  return response.data;
};

export const updateCampusEvent = async (
  id: number | string,
  data: Partial<CampusEvent>,
  token: string = getToken()
) => {
  const response = await API.put(
    `/events/${id}`,
    data,
    authHeaders(token)
  );

  return response.data;
};

export const deleteCampusEvent = async (
  id: number | string,
  token: string = getToken()
) => {
  const response = await API.delete(
    `/events/${id}`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// FEEDBACK
// ======================================

export type FeedbackCategory =
  | "Course"
  | "Instructor"
  | "Facilities"
  | "Administration"
  | "Other";

export interface StudentFeedback {
  id?: number | string;
  feedback_id?: number | string;
  category: FeedbackCategory;
  rating: number;
  message: string;
  [key: string]: any;
}

export const getStudentFeedback = async (token: string) => {
  const response = await API.get(
    "/feedback",
    authHeaders(token)
  );

  return response.data;
};

export const submitStudentFeedback = async (
  data: any,
  token: string = getToken()
) => {
  const response = await API.post(
    "/feedback",
    data,
    authHeaders(token)
  );

  return response.data;
};

export const deleteStudentFeedback = async (
  id: number | string,
  token: string = getToken()
) => {
  const response = await API.delete(
    `/feedback/${id}`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// LOST AND FOUND
// ======================================

export type LostAndFoundType = "Lost" | "Found";
export type LostAndFoundStatus = "Active" | "Resolved";

export interface CreateLostAndFoundItem {
  itemType: LostAndFoundType;
  itemName: string;
  description: string;
  location: string;
  itemDate: string;
  contactInfo: string;
}

export interface LostAndFoundItem extends CreateLostAndFoundItem {
  id: number | string;
  userId?: number;
  isOwner?: boolean;
  status: LostAndFoundStatus;
  createdAt?: string;
}

export interface LostAndFoundFilters {
  type?: LostAndFoundType;
  status?: LostAndFoundStatus;
  search?: string;
}

export const getLostAndFoundItems = async (
  token: string,
  filters: LostAndFoundFilters = {}
) => {
  const response = await API.get(
    "/lost-and-found",
    {
      ...authHeaders(token),
      params: filters,
    }
  );

  return response.data;
};

export const createLostAndFoundItem = async (
  item: CreateLostAndFoundItem,
  token: string
) => {
  const response = await API.post(
    "/lost-and-found",
    item,
    authHeaders(token)
  );

  return response.data;
};

export const updateLostAndFoundStatus = async (
  id: number | string,
  status: LostAndFoundStatus,
  token: string
) => {
  const response = await API.patch(
    `/lost-and-found/${id}/status`,
    { status },
    authHeaders(token)
  );

  return response.data;
};

export const deleteLostAndFoundItem = async (
  id: number | string,
  token: string
) => {
  const response = await API.delete(
    `/lost-and-found/${id}`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// STUDY MATERIALS
// ======================================

export const getStudyMaterials = async (token: string) => {
  const response = await API.get(
    "/materials",
    authHeaders(token)
  );

  return response.data;
};

export const uploadStudyMaterial = async (
  data: FormData,
  token: string
) => {
  const response = await API.post(
    "/materials",
    data,
    authHeaders(token)
  );

  return response.data;
};

export const downloadStudyMaterial = async (
  id: number | string,
  token: string
) => {
  const response = await API.get(
    `/materials/${id}/download`,
    {
      ...authHeaders(token),
      responseType: "blob",
    }
  );

  return response.data;
};

export const deleteStudyMaterial = async (
  id: number | string,
  token: string
) => {
  const response = await API.delete(
    `/materials/${id}`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// COURSE ENROLLMENT
// ======================================

export interface StudentEnrollment {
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

export const getMyEnrollments = async (token: string) => {
  const response = await API.get(
    "/courses/my-enrollments",
    authHeaders(token)
  );

  return response.data;
};

export const enrollInCourse = async (
  data: {
    courseId: number | string;
    semester: string;
    academicYear: string;
  },
  token: string
) => {
  const response = await API.post(
    "/courses/enroll",
    data,
    authHeaders(token)
  );

  return response.data;
};

export const dropCourse = async (
  courseId: number | string,
  semester: string,
  academicYear: string,
  token: string
) => {
  const response = await API.delete(
    `/courses/enroll/${courseId}`,
    {
      ...authHeaders(token),
      data: {
        semester,
        academicYear,
      },
    }
  );

  return response.data;
};

// ======================================
// ADMIN: STUDENT COURSE MANAGEMENT
// ======================================

export interface AdminStudent {
  user_id: number;
  full_name: string;
  email: string;
  student_id: string | null;
  department: string | null;
}

export interface AdminStudentEnrollment {
  id: number;
  user_id: number;
  course_id: number;
  course_code: string;
  course_name: string;
  credit_hours: number;
  semester?: string;
  academic_year?: string;
}

export const searchAdminStudents = async (
  search: string,
  token: string = getToken()
) => {
  const response = await API.get(
    "/admin/student-courses/students",
    {
      ...authHeaders(token),
      params: { search },
    }
  );

  return response.data;
};

export const getAdminStudentCourses = async (
  studentId: number | string,
  token: string = getToken()
) => {
  const response = await API.get(
    `/admin/student-courses/students/${studentId}/courses`,
    authHeaders(token)
  );

  return response.data;
};

export const removeAdminStudentEnrollment = async (
  studentId: number | string,
  enrollmentId: number | string,
  token: string = getToken()
) => {
  const response = await API.delete(
    `/admin/student-courses/students/${studentId}/enrollments/${enrollmentId}`,
    authHeaders(token)
  );

  return response.data;
};
