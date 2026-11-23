
import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

// ======================================
// SHARED AUTH HEADERS
// ======================================

const authHeaders = (token: string) => ({
  headers: {
    Authorization: `Bearer ${token}`,
  },
});

// ======================================
// STUDENT REGISTRATION
// ======================================

export const registerUser = async (
  full_name: string,
  email: string,
  password: string,
  student_id: string,
  department: string
) => {
  const response = await API.post("/auth/register", {
    full_name,
    email,
    password,
    student_id,
    department,
  });

  return response.data;
};

// ======================================
// STUDENT LOGIN
// ======================================

export const loginUser = async (email: string, password: string) => {
  const response = await API.post("/auth/login", {
    email,
    password,
  });

  return response.data;
};

// ======================================
// GET CURRENT USER
// ======================================

export const getCurrentUser = async (token: string) => {
  const response = await API.get("/auth/me", authHeaders(token));
  return response.data;
};

// ======================================
// DASHBOARD
// ======================================

export const getDashboardData = async (token: string) => {
  const response = await API.get("/dashboard", authHeaders(token));
  return response.data;
};

// ======================================
// DASHBOARD ASSIGNMENT STATUS
// ======================================

export const updateAssignmentStatus = async (
  assignmentId: string | number,
  status: "Pending" | "Completed",
  token: string
) => {
  const response = await API.patch(
    `/dashboard/assignments/${assignmentId}/status`,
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
  status: "Pending" | "In Progress" | "Completed";
  priority: "High" | "Medium" | "Low";
}

const assignmentHeaders = (token: string) => authHeaders(token);

export const getPersonalAssignments = async (token: string) => {
  const response = await API.get("/assignments", assignmentHeaders(token));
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
    assignmentHeaders(token)
  );

  return response.data;
};

export const updatePersonalAssignmentStatus = async (
  assignmentId: string | number,
  status: "Pending" | "In Progress" | "Completed",
  token: string
) => {
  const response = await API.patch(
    `/assignments/${assignmentId}/status`,
    { status },
    assignmentHeaders(token)
  );

  return response.data;
};

export const deletePersonalAssignment = async (
  assignmentId: string | number,
  token: string
) => {
  const response = await API.delete(
    `/assignments/${assignmentId}`,
    assignmentHeaders(token)
  );

  return response.data;
};

// ======================================
// ATTENDANCE
// ======================================

export const getAttendanceData = async (token: string) => {
  const response = await API.get("/attendance", authHeaders(token));
  return response.data;
};

// ======================================
// STUDY NOTES
// ======================================

export const getStudyNotes = async (token: string) => {
  const response = await API.get("/notes", authHeaders(token));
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
  const response = await API.post("/notes", note, authHeaders(token));
  return response.data;
};

export const deleteStudyNote = async (
  noteId: string | number,
  token: string
) => {
  const response = await API.delete(`/notes/${noteId}`, authHeaders(token));
  return response.data;
};

// ======================================
// STUDY MATERIALS - PDF
// ======================================

export const getStudyMaterials = async (token: string) => {
  const response = await API.get("/materials", authHeaders(token));
  return response.data;
};

export const uploadStudyMaterial = async (
  title: string,
  courseCode: string,
  file: File,
  token: string
) => {
  const formData = new FormData();

  formData.append("title", title);
  formData.append("courseCode", courseCode);
  formData.append("pdf", file);

  const response = await API.post("/materials", formData, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};

export const downloadStudyMaterial = async (
  materialId: string | number,
  fileName: string,
  token: string
) => {
  const response = await API.get(
    `/materials/${materialId}/download`,
    {
      ...authHeaders(token),
      responseType: "blob",
    }
  );

  const url = window.URL.createObjectURL(response.data);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 1000);
};

export const deleteStudyMaterial = async (
  materialId: string | number,
  token: string
) => {
  const response = await API.delete(
    `/materials/${materialId}`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// CGPA CALCULATOR
// ======================================

export const getCgpaResults = async (token: string) => {
  const response = await API.get("/cgpa", authHeaders(token));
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
  const response = await API.post("/cgpa", data, authHeaders(token));
  return response.data;
};

export const deleteCgpaResults = async (
  semesterId: number,
  token: string
) => {
  const response = await API.delete(
    `/cgpa/${semesterId}`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// STUDENT FEEDBACK
// ======================================

export type FeedbackCategory =
  | "Course"
  | "Instructor"
  | "Facilities"
  | "Administration"
  | "Other";

export interface StudentFeedback {
  id: number;
  category: FeedbackCategory;
  rating: number;
  message: string;
  createdAt: string;
}

export const getStudentFeedback = async (token: string) => {
  const response = await API.get("/feedback", authHeaders(token));
  return response.data;
};

export const submitStudentFeedback = async (
  feedback: {
    category: FeedbackCategory;
    rating: number;
    message: string;
  },
  token: string
) => {
  const response = await API.post(
    "/feedback",
    feedback,
    authHeaders(token)
  );

  return response.data;
};

export const deleteStudentFeedback = async (
  feedbackId: number | string,
  token: string
) => {
  const response = await API.delete(
    `/feedback/${feedbackId}`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// LOST AND FOUND
// ======================================

export type LostAndFoundType = "Lost" | "Found";
export type LostAndFoundStatus = "Active" | "Resolved";

export interface LostAndFoundItem {
  id: number;
  userId: number;
  itemType: LostAndFoundType;
  itemName: string;
  description: string;
  location: string;
  itemDate: string;
  contactInfo: string;
  status: LostAndFoundStatus;
  createdAt: string;
  isOwner: number | boolean;
}

export interface CreateLostAndFoundItem {
  itemType: LostAndFoundType;
  itemName: string;
  description: string;
  location: string;
  itemDate: string;
  contactInfo: string;
}

export const getLostAndFoundItems = async (
  token: string,
  filters?: {
    type?: LostAndFoundType;
    status?: LostAndFoundStatus;
    search?: string;
  }
) => {
  const response = await API.get("/lost-and-found", {
    ...authHeaders(token),
    params: filters,
  });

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
  itemId: number | string,
  status: LostAndFoundStatus,
  token: string
) => {
  const response = await API.patch(
    `/lost-and-found/${itemId}/status`,
    { status },
    authHeaders(token)
  );

  return response.data;
};

export const deleteLostAndFoundItem = async (
  itemId: number | string,
  token: string
) => {
  const response = await API.delete(
    `/lost-and-found/${itemId}`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// ANNOUNCEMENTS
// ======================================

export type UserRole = "Student" | "Teacher" | "Admin";

export interface Announcement {
  id: number;
  title: string;
  summary: string;
  category: string;
  author: string;
  userId: number;
  createdAt: string;
  isOwner: number | boolean;
}

export interface CreateAnnouncement {
  title: string;
  summary: string;
  category: string;
}

// GET ALL ANNOUNCEMENTS

export const getAnnouncements = async (token: string) => {
  const response = await API.get(
    "/announcements",
    authHeaders(token)
  );

  return response.data;
};

// CREATE ANNOUNCEMENT

export const createAnnouncement = async (
  announcement: CreateAnnouncement,
  token: string
) => {
  const response = await API.post(
    "/announcements",
    announcement,
    authHeaders(token)
  );

  return response.data;
};

// UPDATE ANNOUNCEMENT

export const updateAnnouncement = async (
  announcementId: number | string,
  announcement: CreateAnnouncement,
  token: string
) => {
  const response = await API.put(
    `/announcements/${announcementId}`,
    announcement,
    authHeaders(token)
  );

  return response.data;
};

// DELETE ANNOUNCEMENT

export const deleteAnnouncement = async (
  announcementId: number | string,
  token: string
) => {
  const response = await API.delete(
    `/announcements/${announcementId}`,
    authHeaders(token)
  );

  return response.data;
};

// ======================================
// EXPORT API
// ======================================

export default API;
