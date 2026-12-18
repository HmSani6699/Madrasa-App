---
description: Madrasa-App UI/UX design system, mobile-first Bangla conventions, and module patterns
---

# Madrasa-App Design & Architecture Guidelines

Always follow these conventions when creating or redesigning pages in this project.

## 1. Brand Colors, Theme Tokens & Typography
- **Brand Primary**: `#1C7D5A` (hover/deep: `#123628`)
- **Brand Accent (Gold)**: `#EAB33C`
- **Dark-mode-safe semantic tokens** (defined in `src/index.css`):
  - Surface: `bg-surface`
  - Border: `border-border`
  - Main text: `text-fg-main`
  - Muted text: `text-fg-muted`
- **Avoid** hardcoded blue spinners/focus rings/buttons (`blue-500`, `blue-900`, etc.) or light-only `bg-white` / `text-slate-800` inside cards/tables where semantic tokens apply.
- **Font**: Always use `font-bangla` on Bangla UI pages and `toBanglaDigits(...)` (from `src/Pages/Admin/Academic/academicConstants.js`) for displayed numbers/counts.
- **Language**: All visible labels, placeholders, buttons, filter menus, empty states, toasts, and modals must be in **Bangla** unless explicitly asked otherwise.

## 2. Page Wrapper & Header Pattern (Wave-SVG Header)
Match the signature header used in `CreateAdmission.jsx`, `StudentList.jsx`, and `AcademicPageHeader.jsx`:
- **Page wrapper**:
  ```jsx
  <div className="animate-in fade-in duration-500 space-y-4 min-h-[calc(100vh-5rem)] bg-white dark:bg-slate-900 rounded-none md:rounded-3xl overflow-x-hidden px-4 sm:px-6 pb-8 font-bangla">
  ```
- **Header**: Use `AcademicPageHeader` (or the same sticky `-mx-4 sm:-mx-6` header with two translucent overlapping brand-green SVG waves, `viewBox="0 0 375 84"`, circular `ArrowLeft` back button, and bold `#123628 dark:text-white` title).
- **Keep headers clean**:
  - **Do NOT** add subtitles under the page title.
  - **Do NOT** put `+` / Add buttons in the header when the page has a search/filter bar — put the `+` button right beside the search/filter bar instead.
  - **Single-purpose pages**: Keep `showTabs={false}` on pages that should only do one job (e.g., `ClassSetupPage`, `ClassSchedule`). Do not clutter them with unrelated module tabs.

## 3. Search, Filter & Add Bar (One Row)
Reuse `src/Pages/Admin/Academic/AcademicSearchFilterBar.jsx` (or follow its exact layout):
- Always single horizontal row (`flex flex-row items-center gap-2`), mobile-friendly (`min-w-0 flex-1` on the search input).
- **Search input**: `rounded-full`, `bg-surface border-border`, focus border `#1C7D5A`.
- **Filter button**: `rounded-[4px]`, Bangla label (`ফিল্টার`, or active filter name), dropdown popover with `অবস্থা অনুযায়ী ফিল্টার` / reset option (`রিসেট`), click-outside to close.
- **Add (`+`) button**: `rounded-[4px]`, `h-[42px] min-w-[42px]`, `bg-[#1C7D5A] hover:bg-[#123628] text-white` — icon-only on mobile, icon + Bangla label on `sm+`.

## 4. Mobile-First Data Display & Simplification
- **Simplify sidebar menus for mobile**: When creating/managing a feature requires multiple sequential setup menus, prefer combining them into **one clean setup page** with a horizontal **step progress bar** (matching `CreateAdmission.jsx` and `Academic/ClassSetupPage.jsx` — emerald gradient track, centered checkmark circles, gold ring `ring-[#EAB33C]/45` on the active step).
- **Lists**: Compact KPI cards (`grid-cols-3 gap-2.5 sm:gap-4`) at top where useful; stacked cards on mobile (`md:hidden`) and clean table/grid on desktop (`hidden md:block`).
- **Modals**: Reuse `src/components/Modal.jsx` (renders as a native bottom-sheet on mobile and centered modal on desktop).
- **Loading & Empty states**: Skeleton blocks (`animate-pulse`) or clean icon + Bangla message; never leave raw English loading strings.

## 5. Sidebar & i18n Translations
- `Sidebar.jsx` generates translation keys via:
  `name.toLowerCase().replace(/ /g, "_").replace(/&/g, "").replace(/_+/g, "_")`
- Always add matching keys to both `src/locales/bn/translation.json` and `src/locales/en/translation.json` when adding/renaming menu items.
- Keep **backward-compatible `<Navigate>` redirects** in `src/Router/Router.jsx` when consolidating old routes into a unified page.

## 6. Reference Files & Current Academic Module Status
- **Header reference**: `src/Pages/Admin/Academic/AcademicPageHeader.jsx`, `src/Pages/Admin/CreateAdmission.jsx`, `src/Pages/Admin/StudentList.jsx`
- **Search/Filter/Add bar**: `src/Pages/Admin/Academic/AcademicSearchFilterBar.jsx`
- **Constants/helpers**: `src/Pages/Admin/Academic/academicConstants.js`
- **Academic sidebar menu** (`src/navigation/adminNavigation.jsx`) — simplified to 4 items:
  1. `ক্লাস তৈরি` (`/admin/academic/class-setup`) → `Academic/ClassSetupPage.jsx` (4-step progress bar tabs: `তৈরিকৃত ক্লাস`, `ক্লাস`, `সেকশন`, `বিষয়`, reusing `ClassSubjectAssign.jsx`, `ClassList.jsx`, `SectionList.jsx`, `SubjectTypeList.jsx` with `embedded` prop)
  2. `ক্লাস রুটিন` (`/admin/academic/schedule/class`) → `ClassSchedule.jsx` (`showTabs={false}`, clean wave header)
  3. `ক্লাস সিলেবাস` (`/admin/academic/syllabus`) → `ClassSyllabus.jsx` (still has `showTabs={true}` — confirm with user if redesigning)
  4. `শিক্ষক রুটিন` (`/admin/academic/schedule/teacher`) → `TeacherSchedule.jsx` (still has `showTabs={true}` — confirm with user if redesigning)

## 7. Verification
- Preserve all existing API endpoints, request payloads, and business logic when redesigning UI.
- Do not move page files unnecessarily if it breaks imports in `src/Router/Router.jsx`.
- Verify changes with ESLint (`npx eslint <changed files>`) and `npm run build` after larger updates.
