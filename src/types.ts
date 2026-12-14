
export type PageView =
  | 'landing'
  | 'home'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'courses'
  | 'my-courses'
  | 'routine'
  | 'assignments'
  | 'attendance'
  | 'cgpa'
  | 'notes'
  | 'materials'
  | 'feedback'
  | 'lost-and-found'
  | 'announcements'
  | 'events'
  | 'profile'
  | 'admin-student-courses'
  | 'about'
  | 'contact';

export interface UserProfile {
  id?: number;
  user_id?: number;
  full_name?: string;
  name: string;
  email: string;
  role?: string;
  studentId: string;
  major: string;
  department?: string;
  year: string;
  gpa: number;
  avatarUrl: string;
  creditsEarned: number;
  [key: string]: any;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  instructor: string;
  schedule: string;
  room: string;
  credits: number;
  grade: string;
  progress: number;
  color: string;
}

export interface ScheduleItem {
  id: string;
  courseCode: string;
  title: string;
  time: string;
  day: string;
  room: string;
  instructor: string;
  type: string;
}

export interface Assignment {
  id: string;
  title: string;
  courseCode: string;
  dueDate: string;
  dueTime: string;
  status: 'Pending' | 'Completed' | 'In Progress';
  priority: string;
}

export interface Announcement {
  id: string;
  title: string;
  category: string;
  date: string;
  summary: string;
  author: string;
}

export interface NoteItem {
  id: string | number;
  title: string;
  courseCode: string;
  category: 'Lecture Note' | 'Exam Prep' | 'Project' | 'General';
  content: string;
  date: string;
  [key: string]: any;
}

export interface Testimonial {
  [key: string]: any;
}

export interface Feature {
  [key: string]: any;
}

export interface StatItem {
  [key: string]: any;
}

export interface AttendanceRecord {
  id: string | number;
  courseCode: string;
  courseTitle: string;
  attendedClasses: number;
  totalClasses: number;
  [key: string]: any;
}
