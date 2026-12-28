import type { Role } from '@/lib/types';
import { LayoutDashboard, BookOpen, Users, TrendingUp, CalendarDays, Settings, GraduationCap, CirclePlay as PlayCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface SidebarLink {
  label: string;
  icon: LucideIcon;
}

const adminLinks: SidebarLink[] = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Courses', icon: BookOpen },
  { label: 'Students', icon: Users },
  { label: 'Progress Tracker', icon: TrendingUp },
  { label: 'Holidays', icon: CalendarDays },
  { label: 'Settings', icon: Settings },
];

const studentLinks: SidebarLink[] = [
  { label: 'My Dashboard', icon: LayoutDashboard },
  { label: 'My Course', icon: PlayCircle },
  { label: 'Holidays', icon: CalendarDays },
  { label: 'Settings', icon: Settings },
];

export function linksForRole(role: Role): SidebarLink[] {
  return role === 'admin' ? adminLinks : studentLinks;
}

export function brandIcon(): LucideIcon {
  return GraduationCap;
}
