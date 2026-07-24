import { LayoutGrid, CalendarCheck, PencilLine, Users2, School as SchoolIcon, BarChart3, ShieldCheck } from "lucide-react";

export function teacherNav(sectionId) {
  return [
    { to: "/teacher", label: "Dashboard", icon: LayoutGrid },
    { to: sectionId ? `/teacher/attendance/${sectionId}` : "/teacher/attendance", label: "Attendance", icon: CalendarCheck },
    { to: sectionId ? `/teacher/grades/${sectionId}` : "/teacher/grades", label: "Grades", icon: PencilLine },
    { to: "/analytics", label: "Analytics", icon: BarChart3 },
  ];
}

export const ADMIN_NAV = [
  { to: "/admin", label: "Overview", icon: LayoutGrid },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/admin/staff", label: "Manage Staff", icon: Users2 },
  { to: "/admin/schools", label: "Schools", icon: SchoolIcon },
  { to: "/admin/whitelist", label: "Allowed Emails", icon: ShieldCheck },
];
