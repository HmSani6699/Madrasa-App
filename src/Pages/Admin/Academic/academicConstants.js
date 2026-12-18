import {
  LayoutGrid,
  Clock,
  ClipboardList,
  CalendarClock,
} from "lucide-react";

export const ACADEMIC_TABS = [
  {
    key: "class-setup",
    label: "ক্লাস তৈরি",
    shortLabel: "ক্লাস তৈরি",
    path: "/admin/academic/class-setup",
    icon: LayoutGrid,
  },
  {
    key: "class-schedule",
    label: "ক্লাস রুটিন",
    shortLabel: "ক্লাস রুটিন",
    path: "/admin/academic/schedule/class",
    icon: Clock,
  },
  {
    key: "syllabus",
    label: "ক্লাস সিলেবাস",
    shortLabel: "সিলেবাস",
    path: "/admin/academic/syllabus",
    icon: ClipboardList,
  },
  {
    key: "teacher-schedule",
    label: "শিক্ষক রুটিন",
    shortLabel: "শিক্ষক রুটিন",
    path: "/admin/academic/schedule/teacher",
    icon: CalendarClock,
  },
];

export const DAYS_OF_WEEK = [
  "Saturday",
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

export const DAY_LABELS_BN = {
  Saturday: "শনিবার",
  Sunday: "রবিবার",
  Monday: "সোমবার",
  Tuesday: "মঙ্গলবার",
  Wednesday: "বুধবার",
  Thursday: "বৃহস্পতিবার",
  Friday: "শুক্রবার",
};

export const DAY_SHORT_BN = {
  Saturday: "শনি",
  Sunday: "রবি",
  Monday: "সোম",
  Tuesday: "মঙ্গল",
  Wednesday: "বুধ",
  Thursday: "বৃহঃ",
  Friday: "শুক্র",
};

export const toBanglaDigits = (value) => {
  const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(value ?? "").replace(/\d/g, (d) => bnDigits[Number(d)]);
};
