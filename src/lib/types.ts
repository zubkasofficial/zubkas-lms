export type Role = 'admin' | 'student';

export interface Profile {
  id: string;
  role: Role;
  full_name: string | null;
  email: string | null;
  created_at: string;
}

export interface Course {
  id: string;
  title: string;
  description: string | null;
  total_days: number;
  is_active: boolean;
  created_at: string;
}

export interface CourseModule {
  id: string;
  course_id: string;
  title: string;
  order_index: number;
}

export interface Topic {
  id: string;
  course_id: string;
  module_id: string | null;
  day_number: number;
  sort_order: number;
  title: string;
  video_url: string | null;
  bunny_url: string | null;
  vimeo_url: string | null;
  youtube_url: string | null;
  resource_url: string | null;
  notes: string | null;
  created_at: string;
}

export interface CourseWithStats extends Course {
  topic_count: number;
}

export type EnrollmentStatus = 'active' | 'completed' | 'dropped';

export interface EnrollmentWithDetails {
  id: string;
  student_id: string;
  course_id: string;
  join_date: string;
  status: EnrollmentStatus;
  created_at: string;
  student_name: string | null;
  student_email: string | null;
  course_title: string | null;
}
