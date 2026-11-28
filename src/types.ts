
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
  | 'materials'
  | 'feedback'
  | 'lost-and-found'
  | 'announcements'
  | 'events'
  | 'profile'
  | 'about'
  | 'contact';

export interface UserProfile {
  id?: number;
  user_id?: number;
  full_name: string;
  name?: string;
  email: string;
  role?: string;
  studentId?: string;
  major?: string;
  department?: string;
  year?: string;
  gpa?: number;
  avatarUrl?: string;
  creditsEarned?: number;
  [key: string]: any;
}

export interface Course {
  id?: number | string;
  course_id?: number;
  courseCode?: string;
  course_code?: string;
  code?: string;
  title?: string;
  courseTitle?: string;
  course_name?: string;
  name?: string;
  credits?: number;
  instructor?: string;
  teacher?: string;
  description?: string;
  [key: string]: any;
}

export interface ScheduleItem {
  id?: number | string;
  courseCode?: string;
  courseTitle?: string;
  course_code?: string;
  course_name?: string;
  day?: string;
  dayOfWeek?: string;
  startTime?: string;
  endTime?: string;
  start_time?: string;
  end_time?: string;
  time?: string;
  room?: string;
  location?: string;
  [key: string]: any;
}

export interface Assignment {
  id?: number | string;
  assignment_id?: number;
  title?: string;
  description?: string;
  courseCode?: string;
  course_code?: string;
  dueDate?: string;
  due_date?: string;
  status?: string;
  completed?: boolean;
  [key: string]: any;
}

export interface Announcement {
  id?: number | string;
  announcement_id?: number;
  title?: string;
  content?: string;
  message?: string;
  date?: string;
  created_at?: string;
  [key: string]: any;
}
