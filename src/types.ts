
export type PageView =
  | 'landing'
  | 'home'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'courses'
  | 'routine'
  | 'assignments'
  | 'attendance'
  | 'cgpa'
  | 'notes'
  | 'feedback'
  | 'lost-and-found'
  | 'announcements'
  | 'profile'
  | 'about'
  | 'contact';

export type UserRole = 'Student' | 'Teacher' | 'Admin';

export interface UserProfile {
  name: string;
  email: string;
  studentId: string;
  major: string;
  year: string;
  gpa: number;
  avatarUrl: string;
  creditsEarned: number;
  role?: UserRole;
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
  status: 'In Progress' | 'Pending' | 'Completed';
  priority: 'High' | 'Medium' | 'Low';
}

export interface Announcement {
  id: string | number;
  title: string;
  category: string;
  summary: string;
  author: string;
  date?: string;
  createdAt?: string;
  userId?: number;
  isOwner?: boolean | number;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  major: string;
  comment: string;
  rating: number;
  avatar: string;
}

export interface Feature {
  id: string;
  icon: string;
  title: string;
  description: string;
  badge: string;
  targetView: PageView;
  buttonText: string;
}

export interface StatItem {
  id: string;
  icon: string;
  value: string;
  numericValue: number;
  suffix: string;
  label: string;
  description: string;
}

export interface NoteItem {
  id: string;
  title: string;
  courseCode: string;
  content: string;
  date: string;
  category: string;
}

export interface AttendanceRecord {
  id: string;
  courseCode: string;
  courseTitle: string;
  totalClasses: number;
  attendedClasses: number;
}
