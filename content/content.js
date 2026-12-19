/**
 * HEBAT UNAIR - Modern Redesign Content Script
 * Hallmark Theme: Garden / Botanical Almanac
 * Complete Multi-Page Engine (Dashboard, My Courses, Course View, Assignment Submit View)
 */

(function () {
  'use strict';

  // Determine current page route
  function detectCurrentPage() {
    const path = window.location.pathname;
    const search = window.location.search;
    const href = window.location.href;

    // 1. Edit User Profile Page
    if (path.includes('/user/edit.php') || href.includes('editprofile')) {
      return 'editprofile';
    }

    // 2. User Public Profile Page
    if ((path.includes('/user/profile.php') || href.includes('profile_mock')) && !path.includes('/user/edit.php')) {
      return 'profile';
    }

    // 3. Edit Submission Form
    if ((path.includes('/mod/assign/view.php') || href.includes('assign_mock') || href.includes('editsubmission')) &&
        (search.includes('action=editsubmission') || search.includes('action=edit') || href.includes('editsubmission'))) {
      return 'editsubmission';
    }

    // 4. Assignment View
    if (path.includes('/mod/assign/view.php') || href.includes('assign_mock')) {
      return 'assign';
    }

    // 5. Course View
    if (path.includes('/course/view.php') || (href.includes('course') && !href.includes('mycourses') && !href.includes('my/courses'))) {
      return 'course';
    }

    // 6. My Courses Catalog
    if (path.includes('/my/courses.php') || href.includes('catalog')) {
      return 'mycourses';
    }

    // 7. Dashboard
    const isDashboardMock = (href.includes('hebat_mock') || href.includes('hebat_real_mock') || href.includes('dashboard_mock') || href.includes('card_menu') || href.includes('_mock.html')) &&
      !href.includes('course') && !href.includes('assign') && !href.includes('editsubmission') && !href.includes('quiz') &&
      !href.includes('profile') && !href.includes('editprofile');
    if (path === '/' || path === '/index.php' || (path.startsWith('/my/') && !path.includes('courses.php')) || isDashboardMock) {
      return 'dashboard';
    }

    // 8. General / Other Moodle Pages (Quiz, Resource, Forum, Gradebook, etc.)
    return 'general';
  }

  const currentPage = detectCurrentPage();

  let state = {
    modernMode: true,
    pageType: currentPage, // 'dashboard' | 'mycourses' | 'course' | 'assign' | 'editsubmission' | 'profile' | 'editprofile' | 'general'
    activeTab: currentPage === 'mycourses' ? 'mycourses' : 'dashboard',
    viewMode: 'grid', // 'grid' | 'list'
    theme: 'light',
    searchQuery: '',
    selectedCategory: 'all',
    userData: null,
    courses: [],
    events: [],
    hiddenCourseIds: [],
    unhiddenCourseIds: [],
    starredCourseIds: [],
    completedEventIds: [],
    skippedEventIds: [],
    deadlineFilter: 'pending', // 'pending' | 'all' | 'done_skipped'
    calendarMonth: new Date().getMonth(),
    calendarYear: new Date().getFullYear(),
    calendarSelectedDay: new Date().getDate(),
    calendarEvents: [],
    notifications: [],
    notificationEvents: [],
    notificationData: null,
    recentItems: [],
    isCourseIndexOpen: true,
    courseDetails: null,
    assignDetails: null,
    editSubmissionDetails: null,
    profileDetails: null,
    editProfileDetails: null
  };

  const ICONS = {
    home: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    book: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    doc: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
    pen: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    sun: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
    moon: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    search: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    grid: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>',
    list: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
    video: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    checkCircle: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
    skip: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>',
    calendar: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    chevronLeft: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    chevronRight: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
    clock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    graduation: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    building: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><line x1="9" y1="22" x2="9" y2="2"/><line x1="4" y1="12" x2="20" y2="12"/></svg>',
    user: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    quiz: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    link: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    forum: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    arrowRight: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    chevronDown: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    bell: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    logout: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    more: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>',
    star: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    starFilled: '<svg width="14" height="14" viewBox="0 0 24 24" fill="#d97706" stroke="#d97706" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    eye: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
    refresh: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>',
    settings: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    close: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
  };

  const academicNotes = [
    "Semester Ganjil 2026/2027 · Pastikan seluruh tugas dan kuis dikumpulkan sebelum batas akhir pengerjaan.",
    "Periksa jadwal presensi dan materi pertemuan secara berkala pada masing-masing mata kuliah aktif.",
    "Unggah berkas tugas dalam format dokumen standar (.pdf atau .zip) sesuai petunjuk dosen pengampu.",
    "Gunakan Cybercampus UNAIR untuk layanan administrasi KRS, KHS, dan status akademik resmi."
  ];

  // Inisialisasi Utama
  async function init() {
    loadSettings(() => {
      loadCachedData();
      extractPageData();
      saveCachedData();

      if (state.modernMode) {
        renderCurrentView();
        applyTheme(state.theme);
      }

      renderFloatingToggle();
      observeMoodleChanges();
      startAsyncDataPolling();
    });
  }

  function isMockPage() {
    return window.location.href.includes('mock') || window.location.pathname.endsWith('.html');
  }

  // Cross-Page Cache Storage
  function loadCachedData() {
    try {
      const cachedEvents = localStorage.getItem('hebat_cached_events');
      const cachedCourses = localStorage.getItem('hebat_cached_courses');
      const cachedUser = localStorage.getItem('hebat_cached_user');
      const cachedHidden = localStorage.getItem('hebat_hidden_course_ids');
      const cachedUnhidden = localStorage.getItem('hebat_unhidden_course_ids');
      const cachedStarred = localStorage.getItem('hebat_starred_course_ids');
      const cachedRecent = localStorage.getItem('hebat_cached_recent_items');
      const cachedIndexOpen = localStorage.getItem('hebat_course_index_open');
      const cachedCompleted = localStorage.getItem('hebat_completed_events');
      const cachedSkipped = localStorage.getItem('hebat_skipped_events');
      const cachedFilter = localStorage.getItem('hebat_deadline_filter');
      const cachedCalEvents = localStorage.getItem('hebat_cached_cal_events');

      if (cachedEvents) state.events = JSON.parse(cachedEvents);
      if (cachedCourses) state.courses = JSON.parse(cachedCourses);
      if (cachedUser) state.userData = JSON.parse(cachedUser);
      if (cachedHidden) state.hiddenCourseIds = JSON.parse(cachedHidden);
      if (cachedUnhidden) state.unhiddenCourseIds = JSON.parse(cachedUnhidden);
      if (cachedStarred) state.starredCourseIds = JSON.parse(cachedStarred);
      if (cachedRecent) state.recentItems = JSON.parse(cachedRecent);
      if (cachedIndexOpen !== null) state.isCourseIndexOpen = cachedIndexOpen === 'true';
      if (cachedCompleted) state.completedEventIds = JSON.parse(cachedCompleted);
      if (cachedSkipped) state.skippedEventIds = JSON.parse(cachedSkipped);
      if (cachedFilter) state.deadlineFilter = cachedFilter;
      if (cachedCalEvents) state.calendarEvents = JSON.parse(cachedCalEvents);
    } catch (e) {
      // Ignore
    }
  }

  function saveCachedData() {
    try {
      if (state.events && state.events.length > 0) {
        localStorage.setItem('hebat_cached_events', JSON.stringify(state.events));
      }
      if (state.courses && state.courses.length > 0) {
        localStorage.setItem('hebat_cached_courses', JSON.stringify(state.courses));
      }
      if (state.userData && state.userData.name) {
        localStorage.setItem('hebat_cached_user', JSON.stringify(state.userData));
      }
      if (state.completedEventIds) {
        localStorage.setItem('hebat_completed_events', JSON.stringify(state.completedEventIds));
      }
      if (state.skippedEventIds) {
        localStorage.setItem('hebat_skipped_events', JSON.stringify(state.skippedEventIds));
      }
      if (state.deadlineFilter) {
        localStorage.setItem('hebat_deadline_filter', state.deadlineFilter);
      }
      if (state.calendarEvents && state.calendarEvents.length > 0) {
        localStorage.setItem('hebat_cached_cal_events', JSON.stringify(state.calendarEvents));
      }
    } catch (e) {
      // Ignore
    }
  }

  function loadSettings(callback) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
      chrome.storage.sync.get(['modernMode', 'theme', 'viewMode'], (res) => {
        if (res.modernMode !== undefined) state.modernMode = res.modernMode;
        if (res.theme) state.theme = res.theme;
        if (res.viewMode) state.viewMode = res.viewMode;
        callback();
      });
    } else {
      const savedMode = localStorage.getItem('hebat_modern_mode');
      const savedTheme = localStorage.getItem('hebat_theme');
      const savedView = localStorage.getItem('hebat_view_mode');
      if (savedMode !== null) state.modernMode = savedMode === 'true';
      if (savedTheme) state.theme = savedTheme;
      if (savedView) state.viewMode = savedView;
      callback();
    }
  }

  function saveSetting(key, val) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
      const obj = {};
      obj[key] = val;
      chrome.storage.sync.set(obj);
    }
    localStorage.setItem(`hebat_${key}`, val);
  }

  // Ekstraksi Data sesuai Halaman
  function extractPageData() {
    if (!window.HebatParser) return false;

    // 1. User Profile
    const freshUser = window.HebatParser.parseUserProfile();
    if (freshUser && freshUser.name !== 'Mahasiswa UNAIR') {
      state.userData = freshUser;
    }

    // 2. Global Courses & Events
    const freshCourses = window.HebatParser.parseCourses();
    if (freshCourses && freshCourses.length > 0) {
      state.courses = freshCourses;
    }

    const freshEvents = window.HebatParser.parseTimelineEvents();
    if (freshEvents && freshEvents.length > 0) {
      state.events = freshEvents;
    }

    // 3. Course View Page
    if (state.pageType === 'course') {
      state.courseDetails = window.HebatParser.parseCourseDetails();
    }

    // 4. Assignment Page
    if (state.pageType === 'assign') {
      state.assignDetails = window.HebatParser.parseAssignDetails();
    }

    // 5. Edit Submission Page
    if (state.pageType === 'editsubmission') {
      state.editSubmissionDetails = window.HebatParser.parseEditSubmissionDetails();
    }

    // 6. User Profile Page
    if (state.pageType === 'profile') {
      state.profileDetails = window.HebatParser.parseProfileDetails();
    }

    // 7. Edit Profile Page
    if (state.pageType === 'editprofile') {
      state.editProfileDetails = window.HebatParser.parseEditProfileDetails();
    }

    // 8. Recently Accessed Items (Dashboard)
    if (state.pageType === 'dashboard' && window.HebatParser.parseRecentlyAccessedItems) {
      const recent = window.HebatParser.parseRecentlyAccessedItems();
      if (recent && recent.length > 0) {
        state.recentItems = recent;
        try {
          localStorage.setItem('hebat_cached_recent_items', JSON.stringify(state.recentItems));
        } catch (e) {}
      }
    }

    // 9. Calendar Month Events
    if (window.HebatParser.parseCalendarMonthEvents) {
      const freshCal = window.HebatParser.parseCalendarMonthEvents();
      if (freshCal && freshCal.length > 0) {
        state.calendarEvents = freshCal;
      }
    }

    // 10. Moodle Popover Notifications
    if (window.HebatParser.parseNotifications) {
      const notifData = window.HebatParser.parseNotifications();
      if (notifData) {
        state.notificationData = notifData;
        state.notifications = notifData.notifications || [];
        if (notifData.unreadCount !== undefined && (!state.userData || !state.userData.unreadNotifications)) {
          if (!state.userData) state.userData = {};
          state.userData.unreadNotifications = notifData.unreadCount;
        }

        const notifEvents = [];
        (notifData.notifications || []).forEach(n => {
          if (n.dueEvent) {
            notifEvents.push(n.dueEvent);
          }
        });
        state.notificationEvents = notifEvents;
      }
    }

    saveCachedData();

    // Badge notifikasi (mengecualikan tugas yang sudah submit atau dilewati)
    const activeTasks = state.events.filter(e => !isEventCompleted(e) && !isEventSkipped(e) && !e.isOverdue);
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      try {
        chrome.runtime.sendMessage({ type: 'UPDATE_PENDING_TASKS_COUNT', count: activeTasks.length });
      } catch (e) {
        // Ignored
      }
    }

    return true;
  }

  function startAsyncDataPolling() {
    let retries = 0;
    const maxRetries = 8;
    const interval = setInterval(() => {
      retries++;
      const hasNew = extractPageData();
      if (hasNew || retries >= maxRetries) {
        if (state.modernMode) {
          updateDynamicDataUI();
        }
        if (state.courses.length > 0) {
          clearInterval(interval);
        }
      }
    }, 600);
  }

  function getVisibleCourses() {
    if (!state.courses) return [];
    return state.courses.filter(c => {
      if (state.unhiddenCourseIds && state.unhiddenCourseIds.includes(c.id)) return true;
      if (state.hiddenCourseIds && state.hiddenCourseIds.includes(c.id)) return false;
      return !c.isHidden;
    });
  }

  function getHiddenCourses() {
    if (!state.courses) return [];
    return state.courses.filter(c => {
      if (state.unhiddenCourseIds && state.unhiddenCourseIds.includes(c.id)) return false;
      if (state.hiddenCourseIds && state.hiddenCourseIds.includes(c.id)) return true;
      return Boolean(c.isHidden);
    });
  }

  function getStarredCourses() {
    return getVisibleCourses().filter(c => c.isStarred || (state.starredCourseIds && state.starredCourseIds.includes(c.id)));
  }

  function getActiveSemesterCourses() {
    const visible = getVisibleCourses();
    if (visible.length === 0) return [];
    const activeSem = visible[0]?.semester;
    if (!activeSem) return visible;

    const activeCourses = visible.filter(c => c.semester === activeSem);
    return activeCourses.length > 0 ? activeCourses : visible;
  }

  // =========================================================================
  // TASK STATUS (SUBMITTED / COMPLETED / SKIPPED) HELPERS
  // =========================================================================
  function getEventKey(event) {
    if (!event) return '';
    return (event.title || event.id || '').trim();
  }

  function isEventCompleted(event) {
    if (!event) return false;
    const key = getEventKey(event);
    return (state.completedEventIds && state.completedEventIds.includes(key)) || Boolean(event.isCompleted);
  }

  function isEventSkipped(event) {
    if (!event) return false;
    const key = getEventKey(event);
    return Boolean(state.skippedEventIds && state.skippedEventIds.includes(key));
  }

  function toggleEventCompleted(key) {
    if (!key) return;
    const isDone = state.completedEventIds.includes(key);
    if (isDone) {
      state.completedEventIds = state.completedEventIds.filter(k => k !== key);
    } else {
      state.completedEventIds.push(key);
      state.skippedEventIds = state.skippedEventIds.filter(k => k !== key);
    }
    saveCachedData();
    updateDynamicDataUI();
  }

  function toggleEventSkipped(key) {
    if (!key) return;
    const isSkip = state.skippedEventIds.includes(key);
    if (isSkip) {
      state.skippedEventIds = state.skippedEventIds.filter(k => k !== key);
    } else {
      state.skippedEventIds.push(key);
      state.completedEventIds = state.completedEventIds.filter(k => k !== key);
    }
    saveCachedData();
    updateDynamicDataUI();
  }

  // =========================================================================
  // CALENDAR CALCULATION & MONTH ENGINE
  // =========================================================================
  const INDO_MONTH_NAMES = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  function getAllCombinedEvents() {
    const list = [...state.events];

    (state.calendarEvents || []).forEach(ce => {
      list.push(ce);
    });

    (state.notificationEvents || []).forEach(ne => {
      list.push(ne);
    });

    if (window.HebatParser && window.HebatParser.consolidateEventsWithLatestDeadline) {
      return window.HebatParser.consolidateEventsWithLatestDeadline(list);
    }
    return list;
  }

  function buildMonthCalendar(year, month, events) {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const totalDays = lastDay.getDate();

    let startDayOfWeek = firstDay.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
    let leadingBlanks = (startDayOfWeek + 6) % 7; // Monday-first: Mon=0, Sun=6

    const days = [];
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = leadingBlanks - 1; i >= 0; i--) {
      days.push({
        day: prevMonthLastDay - i,
        month: month - 1,
        year: year,
        isCurrentMonth: false,
        events: []
      });
    }

    const today = new Date();
    const isCurrentYearMonth = (today.getFullYear() === year && today.getMonth() === month);
    const todayDate = today.getDate();

    for (let d = 1; d <= totalDays; d++) {
      const dayEvents = (events || []).filter(e => {
        if (e.day === d && (e.month === undefined || e.month === month)) return true;
        if (e.formattedDate && e.formattedDate.includes(`${d} `)) return true;
        return false;
      });

      days.push({
        day: d,
        month: month,
        year: year,
        isCurrentMonth: true,
        isToday: isCurrentYearMonth && d === todayDate,
        isSelected: d === state.calendarSelectedDay,
        events: dayEvents
      });
    }

    const totalCells = Math.ceil(days.length / 7) * 7;
    let nextDay = 1;
    while (days.length < totalCells) {
      days.push({
        day: nextDay++,
        month: month + 1,
        year: year,
        isCurrentMonth: false,
        events: []
      });
    }

    return days;
  }

  function toggleHideCourse(courseId) {
    if (!courseId) return;
    const isCurrentlyHidden = getHiddenCourses().some(c => c.id === courseId);

    if (isCurrentlyHidden) {
      // Restore / Unhide
      state.hiddenCourseIds = state.hiddenCourseIds.filter(id => id !== courseId);
      if (!state.unhiddenCourseIds.includes(courseId)) {
        state.unhiddenCourseIds.push(courseId);
      }
      // Sync with Moodle native restore action if present in DOM
      const nativeRestoreBtn = document.querySelector(`a[data-action="show"][data-course-id="${courseId}"], button[data-action="show"][data-course-id="${courseId}"]`);
      if (nativeRestoreBtn) nativeRestoreBtn.click();
    } else {
      // Hide / Remove from view
      state.unhiddenCourseIds = state.unhiddenCourseIds.filter(id => id !== courseId);
      if (!state.hiddenCourseIds.includes(courseId)) {
        state.hiddenCourseIds.push(courseId);
      }
      // Sync with Moodle native hide action if present in DOM
      const nativeHideBtn = document.querySelector(`a[data-action="hide"][data-course-id="${courseId}"], button[data-action="hide"][data-course-id="${courseId}"]`);
      if (nativeHideBtn) nativeHideBtn.click();
    }

    try {
      localStorage.setItem('hebat_hidden_course_ids', JSON.stringify(state.hiddenCourseIds));
      localStorage.setItem('hebat_unhidden_course_ids', JSON.stringify(state.unhiddenCourseIds));
    } catch (e) {}

    state.courses.forEach(c => {
      if (c.id === courseId) {
        c.isHidden = !isCurrentlyHidden;
      }
    });

    updateDynamicDataUI();
  }

  function toggleStarCourse(courseId) {
    if (!courseId) return;
    const isStarred = (state.starredCourseIds && state.starredCourseIds.includes(courseId)) || 
      state.courses.some(c => c.id === courseId && c.isStarred);

    if (isStarred) {
      state.starredCourseIds = state.starredCourseIds.filter(id => id !== courseId);
      const nativeUnstarBtn = document.querySelector(`a[data-action="remove-favourite"][data-course-id="${courseId}"]`);
      if (nativeUnstarBtn) nativeUnstarBtn.click();
    } else {
      if (!state.starredCourseIds.includes(courseId)) {
        state.starredCourseIds.push(courseId);
      }
      const nativeStarBtn = document.querySelector(`a[data-action="add-favourite"][data-course-id="${courseId}"]`);
      if (nativeStarBtn) nativeStarBtn.click();
    }

    try {
      localStorage.setItem('hebat_starred_course_ids', JSON.stringify(state.starredCourseIds));
    } catch (e) {}

    state.courses.forEach(c => {
      if (c.id === courseId) {
        c.isStarred = !isStarred;
      }
    });

    updateDynamicDataUI();
  }

  function updateCalendarWidgetUI() {
    const calEl = document.getElementById('hebat-dashboard-calendar');
    if (calEl) {
      calEl.outerHTML = renderCalendarWidgetHTML();
    }
  }

  function updateDynamicDataUI() {
    const visibleCourses = getVisibleCourses();
    const activeSemesterCourses = getActiveSemesterCourses();

    const badge = document.querySelector('#tab-btn-mycourses .hebat-tab-counter');
    if (badge) badge.textContent = visibleCourses.length.toString();

    const statMatkul = document.querySelector('.hebat-stat-num.stat-matkul');
    if (statMatkul) statMatkul.textContent = activeSemesterCourses.length.toString();

    const statTasks = document.querySelector('.hebat-stat-num.stat-tasks');
    if (statTasks) {
      const urgentTasks = state.events.filter(e => !isEventCompleted(e) && !isEventSkipped(e) && (e.urgency === 'urgent' || e.urgency === 'warning' || !e.isOverdue));
      statTasks.textContent = urgentTasks.length.toString();
    }

    const btnAll = document.querySelector('#btn-goto-mycourses span');
    if (btnAll) btnAll.textContent = `Semua Mata Kuliah (${visibleCourses.length})`;

    const topGrid = document.querySelector('#pane-dashboard .hebat-courses-grid');
    if (topGrid) topGrid.innerHTML = renderCoursesCards(activeSemesterCourses, false, true);

    const filterPills = document.getElementById('mycourses-filter-pills');
    if (filterPills) filterPills.innerHTML = renderFilterPillsHTML();

    const allGrid = document.getElementById('mycourses-container');
    if (allGrid) allGrid.innerHTML = renderFilteredCoursesHTML();

    const deadlines = document.querySelector('.hebat-deadlines-container');
    if (deadlines) deadlines.innerHTML = renderDeadlinesHTML();

    updateCalendarWidgetUI();
  }

  function getLogoUrl() {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
      try {
        return chrome.runtime.getURL('assets/unair_logo.png');
      } catch (e) {
        // Fallback
      }
    }
    return '../assets/unair_logo.png';
  }

  // =========================================================================
  // VIEW DISPATCHER
  // =========================================================================
  function renderCurrentView() {
    let appContainer = document.getElementById('hebat-modern-app');
    if (!appContainer) {
      appContainer = document.createElement('div');
      appContainer.id = 'hebat-modern-app';
      document.body.prepend(appContainer);
    }

    if (state.pageType === 'profile') {
      document.body.classList.remove('hebat-garden-overlay');
      document.body.classList.add('hebat-modern-active');
      appContainer.innerHTML = renderProfileViewHTML();
    } else if (state.pageType === 'editprofile') {
      document.body.classList.remove('hebat-garden-overlay');
      document.body.classList.add('hebat-modern-active');
      appContainer.innerHTML = renderEditProfileViewHTML();
      mountNativeProfileForm();
    } else if (state.pageType === 'course') {
      document.body.classList.remove('hebat-garden-overlay');
      document.body.classList.add('hebat-modern-active');
      appContainer.innerHTML = renderCourseViewHTML();
    } else if (state.pageType === 'editsubmission') {
      document.body.classList.remove('hebat-garden-overlay');
      document.body.classList.add('hebat-modern-active');
      appContainer.innerHTML = renderEditSubmissionViewHTML();
      mountNativeSubmissionForm();
    } else if (state.pageType === 'assign') {
      document.body.classList.remove('hebat-garden-overlay');
      document.body.classList.add('hebat-modern-active');
      appContainer.innerHTML = renderAssignViewHTML();
    } else if (state.pageType === 'dashboard' || state.pageType === 'mycourses') {
      document.body.classList.remove('hebat-garden-overlay');
      document.body.classList.add('hebat-modern-active');
      appContainer.innerHTML = renderDashboardAndCatalogHTML();
    } else {
      // General / Other Moodle Pages (Quiz, Resource, Forum, Gradebook, etc.)
      // Maintain full Moodle functionality without hiding native content
      document.body.classList.remove('hebat-modern-active');
      document.body.classList.add('hebat-garden-overlay');
      appContainer.innerHTML = renderMastheadHTML();
    }

    attachEventListeners();
  }

  // Native Form Adoption for Edit Submission View
  let nativeFormMountState = {
    form: null,
    parent: null,
    nextSibling: null
  };

  function mountNativeSubmissionForm() {
    const form = document.querySelector('form#mform1, form.mform');
    const slot = document.getElementById('hebat-submission-form-slot');
    if (!form || !slot) return;

    if (!nativeFormMountState.form) {
      nativeFormMountState.form = form;
      nativeFormMountState.parent = form.parentNode;
      nativeFormMountState.nextSibling = form.nextSibling;
    }

    slot.appendChild(form);
    form.classList.add('hebat-adopted-mform');
  }

  function restoreNativeSubmissionForm() {
    if (nativeFormMountState.form && nativeFormMountState.parent) {
      if (nativeFormMountState.nextSibling) {
        nativeFormMountState.parent.insertBefore(nativeFormMountState.form, nativeFormMountState.nextSibling);
      } else {
        nativeFormMountState.parent.appendChild(nativeFormMountState.form);
      }
      nativeFormMountState.form.classList.remove('hebat-adopted-mform');
    }
  }

  // Native Form Adoption for Edit Profile View (/user/edit.php)
  let nativeProfileFormMountState = {
    form: null,
    parent: null,
    nextSibling: null
  };

  function mountNativeProfileForm() {
    const form = document.querySelector('form#mform1, form.mform');
    const slot = document.getElementById('hebat-profile-form-slot');
    if (!form || !slot) return;

    if (!nativeProfileFormMountState.form) {
      nativeProfileFormMountState.form = form;
      nativeProfileFormMountState.parent = form.parentNode;
      nativeProfileFormMountState.nextSibling = form.nextSibling;
    }

    slot.appendChild(form);
    form.classList.add('hebat-adopted-profile-form');
  }

  function restoreNativeProfileForm() {
    if (nativeProfileFormMountState.form && nativeProfileFormMountState.parent) {
      if (nativeProfileFormMountState.nextSibling) {
        nativeProfileFormMountState.parent.insertBefore(nativeProfileFormMountState.form, nativeProfileFormMountState.nextSibling);
      } else {
        nativeProfileFormMountState.parent.appendChild(nativeProfileFormMountState.form);
      }
      nativeProfileFormMountState.form.classList.remove('hebat-adopted-profile-form');
    }
  }

  // =========================================================================
  // MASTHEAD (Common Editorial Topbar)
  // =========================================================================
  function renderMastheadHTML() {
    const logoUrl = getLogoUrl();
    const isDashboardActive = state.pageType === 'dashboard' || state.activeTab === 'dashboard';
    const isMyCoursesActive = state.pageType === 'mycourses' || state.activeTab === 'mycourses';
    const isProfileActive = state.pageType === 'profile' || state.pageType === 'editprofile';

    const visibleCourses = getVisibleCourses();
    const u = state.userData || {};
    const profileUrl = u.profileUrl || 'https://hebat.elearning.unair.ac.id/user/profile.php';
    const editProfileUrl = u.editProfileUrl || (u.userId ? `https://hebat.elearning.unair.ac.id/user/edit.php?id=${u.userId}&returnto=profile` : profileUrl);
    const gradesUrl = u.gradesUrl || 'https://hebat.elearning.unair.ac.id/grade/report/overview/index.php';
    const calendarUrl = u.calendarUrl || 'https://hebat.elearning.unair.ac.id/calendar/view.php';
    const privateFilesUrl = u.privateFilesUrl || 'https://hebat.elearning.unair.ac.id/user/files.php';
    const logoutUrl = u.logoutUrl || 'https://hebat.elearning.unair.ac.id/login/logout.php';
    const unreadNotif = u.unreadNotifications || 0;

    return `
      <header class="hebat-masthead" role="banner">
        <div class="hebat-masthead-inner">
          <div class="hebat-masthead-bar">
            <!-- Brand Link -->
            <a href="https://hebat.elearning.unair.ac.id/my/" class="hebat-brand-link">
              <img src="${logoUrl}" alt="Logo UNAIR" class="hebat-brand-logo" />
              <div class="hebat-brand-titles">
                <span class="hebat-wordmark">HEBAT UNAIR</span>
                <span class="hebat-sub-wordmark">Sistem Pembelajaran Terintegrasi</span>
              </div>
            </a>

            <!-- Navigation Tabs -->
            <nav class="hebat-nav-tabs" aria-label="Navigasi Utama">
              <a href="https://hebat.elearning.unair.ac.id/my/" id="tab-btn-dashboard" class="hebat-tab-btn ${isDashboardActive ? 'active' : ''}">
                <span class="hebat-tab-icon">${ICONS.home}</span>
                <span>Beranda</span>
              </a>
              <a href="https://hebat.elearning.unair.ac.id/my/courses.php" id="tab-btn-mycourses" class="hebat-tab-btn ${isMyCoursesActive ? 'active' : ''}">
                <span class="hebat-tab-icon">${ICONS.book}</span>
                <span>Mata Kuliah</span>
                <span class="hebat-tab-counter">${visibleCourses.length}</span>
              </a>
              ${state.pageType === 'course' ? `
                <span class="hebat-tab-btn active" style="cursor:default;">
                  <span class="hebat-tab-icon">${ICONS.book}</span>
                  <span>Ruang Kuliah</span>
                </span>
              ` : ''}
              ${state.pageType === 'assign' || state.pageType === 'editsubmission' ? `
                <span class="hebat-tab-btn active" style="cursor:default;">
                  <span class="hebat-tab-icon">${ICONS.pen}</span>
                  <span>Penugasan</span>
                </span>
              ` : ''}
              ${isProfileActive ? `
                <span class="hebat-tab-btn active" style="cursor:default;">
                  <span class="hebat-tab-icon">${ICONS.user}</span>
                  <span>${state.pageType === 'editprofile' ? 'Edit Profil' : 'Profil Mahasiswa'}</span>
                </span>
              ` : ''}
            </nav>

            <!-- Actions -->
            <div class="hebat-nav-actions">
              <!-- Notification Popover Wrapper -->
              <div class="hebat-notif-wrapper" id="hebat-notif-wrapper">
                <button type="button" class="hebat-notif-btn" id="hebat-notif-toggle-btn" aria-haspopup="true" aria-expanded="false" title="Notifikasi (${unreadNotif} belum dibaca)">
                  ${ICONS.bell}
                  ${unreadNotif > 0 ? `<span class="hebat-notif-badge">${unreadNotif}</span>` : ''}
                </button>

                <div class="hebat-notif-dropdown" id="hebat-notif-dropdown" role="dialog" aria-label="Notifikasi">
                  <div class="hebat-notif-header">
                    <span class="hebat-notif-title">Notifications</span>
                    <div class="hebat-notif-actions">
                      <button type="button" class="hebat-notif-action-btn" id="hebat-notif-mark-read" title="Tandai semua sebagai sudah dibaca">
                        ${ICONS.check}
                      </button>
                      <a href="${(state.notificationData && state.notificationData.preferencesUrl) || 'https://hebat.elearning.unair.ac.id/message/notificationpreferences.php'}" class="hebat-notif-action-btn" title="Preferensi notifikasi" target="_blank" rel="noopener">
                        ${ICONS.settings}
                      </a>
                      <button type="button" class="hebat-notif-action-btn" id="hebat-notif-close" title="Tutup">
                        ${ICONS.close}
                      </button>
                    </div>
                  </div>

                  <div class="hebat-notif-body">
                    ${renderNotificationItemsHTML()}
                  </div>

                  <div class="hebat-notif-footer">
                    <a href="${(state.notificationData && state.notificationData.allNotificationsUrl) || 'https://hebat.elearning.unair.ac.id/message/output/popup/notifications.php'}" class="hebat-notif-see-all">
                      Lihat semua
                    </a>
                  </div>
                </div>
              </div>

              <!-- Theme Toggle -->
              <button id="hebat-theme-toggle" class="hebat-theme-btn" title="Ganti Tema">
                ${state.theme === 'dark' ? ICONS.sun : ICONS.moon}
              </button>

              <!-- User Menu Dropdown -->
              <div class="hebat-user-menu-wrapper" id="hebat-user-menu-wrapper">
                <button type="button" class="hebat-user-badge" id="hebat-user-badge-btn" aria-haspopup="true" aria-expanded="false" title="Menu Akun Mahasiswa">
                  ${u.avatarUrl 
                    ? `<img src="${u.avatarUrl}" class="hebat-avatar-img" alt="Avatar"/>` 
                    : `<div class="hebat-avatar-fallback">${getInitials(u.name || 'M')}</div>`
                  }
                  <span class="hebat-user-fullname">${escapeHtml(u.name || 'Mahasiswa UNAIR')}</span>
                  <span class="hebat-user-chevron">${ICONS.chevronDown}</span>
                </button>

                <div class="hebat-user-dropdown" id="hebat-user-dropdown-menu" role="menu" aria-label="Menu Pengguna">
                  <div class="hebat-dropdown-user-header">
                    <span class="hebat-dropdown-name">${escapeHtml(u.name || 'Mahasiswa UNAIR')}</span>
                    <span class="hebat-dropdown-role">${escapeHtml(u.nim ? 'NIM ' + u.nim : 'Mahasiswa Aktif UNAIR')}</span>
                  </div>
                  <div class="hebat-dropdown-divider"></div>
                  <a href="${profileUrl}" class="hebat-dropdown-item" role="menuitem">
                    ${ICONS.user}
                    <span>Profil Mahasiswa</span>
                  </a>
                  <a href="${editProfileUrl}" class="hebat-dropdown-item" role="menuitem">
                    ${ICONS.pen}
                    <span>Edit Profil</span>
                  </a>
                  <a href="${gradesUrl}" class="hebat-dropdown-item" role="menuitem">
                    ${ICONS.graduation}
                    <span>Nilai Perkuliahan</span>
                  </a>
                  <a href="${calendarUrl}" class="hebat-dropdown-item" role="menuitem">
                    ${ICONS.clock}
                    <span>Kalender Akademik</span>
                  </a>
                  <a href="${privateFilesUrl}" class="hebat-dropdown-item" role="menuitem">
                    ${ICONS.doc}
                    <span>Berkas Pribadi</span>
                  </a>
                  <div class="hebat-dropdown-divider"></div>
                  <a href="${logoutUrl}" class="hebat-dropdown-item logout" role="menuitem">
                    ${ICONS.logout}
                    <span>Keluar (Log out)</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
    `;
  }

  function renderNotificationItemsHTML() {
    const list = state.notifications || [];
    if (list.length === 0) {
      return `
        <div class="hebat-notif-empty">
          <div class="hebat-notif-empty-icon">${ICONS.bell}</div>
          <p>Tidak ada notifikasi baru</p>
        </div>
      `;
    }

    return list.map(notif => {
      const isUnread = notif.isUnread;
      const targetUrl = notif.url && notif.url !== '#' ? notif.url : 'https://hebat.elearning.unair.ac.id/message/output/popup/notifications.php';
      return `
        <a href="${targetUrl}" class="hebat-notif-item ${isUnread ? 'unread' : ''}" data-notif-id="${notif.id}">
          <div class="hebat-notif-item-icon">
            ${notif.iconUrl 
              ? `<img src="${notif.iconUrl}" class="hebat-notif-icon-img" alt=""/>` 
              : `<div class="hebat-notif-icon-fallback">${ICONS.bell}</div>`
            }
          </div>
          <div class="hebat-notif-item-content">
            <div class="hebat-notif-item-text">${escapeHtml(notif.text)}</div>
            <div class="hebat-notif-item-time">${escapeHtml(notif.timeAgo || 'Baru saja')}</div>
          </div>
          ${isUnread ? '<span class="hebat-notif-unread-dot" title="Belum dibaca"></span>' : ''}
        </a>
      `;
    }).join('');
  }

  // =========================================================================
  // VIEW 1 & 2: DASHBOARD & MY COURSES (Beranda & Katalog)
  // =========================================================================
  function renderDashboardAndCatalogHTML() {
    const academicNote = academicNotes[Math.floor(Math.random() * academicNotes.length)];
    const timeGreeting = getGreeting();
    const visibleCourses = getVisibleCourses();
    const activeSemesterCourses = getActiveSemesterCourses();
    const allCombined = getAllCombinedEvents();
    const urgentTasks = allCombined.filter(e => !isEventCompleted(e) && !isEventSkipped(e) && (e.urgency === 'urgent' || e.urgency === 'warning' || !e.isOverdue));
    const studentName = state.userData?.name ? state.userData.name.split(' ')[0] : 'Mahasiswa';

    return `
      ${renderMastheadHTML()}

      <main class="hebat-main-container">
        
        <!-- PANE 1: BERANDA DASHBOARD -->
        <div id="pane-dashboard" class="hebat-pane ${state.activeTab === 'dashboard' ? 'active' : ''}">
          <section class="hebat-hero-almanac">
            <div>
              <p class="hebat-hero-tagline">${timeGreeting}, ${escapeHtml(studentName)}</p>
              <h1 class="hebat-hero-headline">Portal Akademik & Pembelajaran</h1>
              <p class="hebat-hero-quote">${academicNote}</p>
            </div>
            <div class="hebat-hero-stats">
              <div class="hebat-stat-card">
                <div class="hebat-stat-num stat-matkul">${activeSemesterCourses.length}</div>
                <div class="hebat-stat-lbl">Mata Kuliah Aktif</div>
              </div>
              <div class="hebat-stat-card">
                <div class="hebat-stat-num stat-tasks">${urgentTasks.length}</div>
                <div class="hebat-stat-lbl">Agenda Tugas Aktif</div>
              </div>
            </div>
          </section>

          <div class="hebat-bento-grid">
            <div class="hebat-main-col">
              <!-- KALENDER TUGAS & AGENDA (Modern Monthly Widget) -->
              ${renderCalendarWidgetHTML()}

              <div class="hebat-section-head" style="margin-top: 2rem;">
                <h2 class="hebat-section-title">Mata Kuliah Semester Ini (${activeSemesterCourses.length})</h2>
                <button id="btn-goto-mycourses" class="hebat-see-all">
                  <span>Semua Mata Kuliah (${visibleCourses.length})</span>
                  ${ICONS.arrowRight}
                </button>
              </div>

              <div class="hebat-courses-grid compact-grid">
                ${renderCoursesCards(activeSemesterCourses, false, true)}
              </div>
            </div>

            <aside class="hebat-sidebar">
              ${state.recentItems && state.recentItems.length > 0 ? `
                <div class="hebat-widget hebat-recent-widget">
                  <div class="hebat-widget-head">
                    <h3 class="hebat-widget-title">Aktivitas Terakhir Diakses</h3>
                    <span class="hebat-tab-counter">${state.recentItems.length}</span>
                  </div>
                  <div class="hebat-recent-items-list">
                    ${renderRecentItemsHTML()}
                  </div>
                </div>
              ` : ''}

              <div class="hebat-widget">
                <div class="hebat-widget-head">
                  <h3 class="hebat-widget-title">Tenggat Waktu & Agenda</h3>
                  <span class="hebat-tab-counter">${state.events.length}</span>
                </div>
                <div class="hebat-deadlines-container">
                  ${renderDeadlinesHTML()}
                </div>
              </div>

              <div class="hebat-widget">
                <div class="hebat-widget-head">
                  <h3 class="hebat-widget-title">Tautan Layanan Kampus</h3>
                </div>
                <div class="hebat-portals-grid">
                  <a href="https://cybercampus.unair.ac.id" target="_blank" class="hebat-portal-item">
                    ${ICONS.graduation}
                    <span>Cybercampus</span>
                  </a>
                  <a href="https://aula.unair.ac.id" target="_blank" class="hebat-portal-item">
                    ${ICONS.building}
                    <span>AULA UNAIR</span>
                  </a>
                  <a href="https://lib.unair.ac.id" target="_blank" class="hebat-portal-item">
                    ${ICONS.book}
                    <span>Perpustakaan</span>
                  </a>
                  <a href="https://unair.zoom.us" target="_blank" class="hebat-portal-item">
                    ${ICONS.video}
                    <span>Portal Zoom</span>
                  </a>
                </div>
              </div>
            </aside>
          </div>
        </div>

        <!-- PANE 2: MY COURSES -->
        <div id="pane-mycourses" class="hebat-pane ${state.activeTab === 'mycourses' ? 'active' : ''}">
          <div class="hebat-toolbar">
            <div class="hebat-search-wrapper">
              <span class="hebat-search-icon">${ICONS.search}</span>
              <input 
                type="text" 
                id="mycourses-search-input" 
                class="hebat-search-input"
                placeholder="Cari mata kuliah, kode, atau semester..."
                value="${escapeHtml(state.searchQuery)}"
              />
            </div>

            <div class="hebat-filter-pills" id="mycourses-filter-pills">
              ${renderFilterPillsHTML()}
            </div>

            <div class="hebat-view-btns">
              <button id="btn-view-grid" class="hebat-view-btn ${state.viewMode === 'grid' ? 'active' : ''}" title="Tampilan Grid">${ICONS.grid}</button>
              <button id="btn-view-list" class="hebat-view-btn ${state.viewMode === 'list' ? 'active' : ''}" title="Tampilan Daftar">${ICONS.list}</button>
            </div>
          </div>

          <div id="mycourses-container" class="hebat-courses-grid ${state.viewMode === 'list' ? 'list-view' : ''}">
            ${renderFilteredCoursesHTML()}
          </div>
        </div>

      </main>
    `;
  }

  // =========================================================================
  // VIEW 3: COURSE SINGLE VIEW (/course/view.php?id=...)
  // =========================================================================
  function renderCourseViewHTML() {
    const c = state.courseDetails || {
      title: 'Mata Kuliah',
      courseCode: 'KULIAH',
      category: 'Semester Aktif',
      semester: '2026Ganjil',
      sections: []
    };

    return `
      ${renderMastheadHTML()}

      <main class="hebat-main-container">
        <div class="hebat-course-view">
          
          <!-- Header Card -->
          <div class="hebat-course-header-card">
            <div class="hebat-course-breadcrumb">
              <a href="https://hebat.elearning.unair.ac.id/my/">Beranda</a>
              <span>/</span>
              <a href="https://hebat.elearning.unair.ac.id/my/courses.php">Mata Kuliah</a>
              <span>/</span>
              <span>${escapeHtml(c.title)}</span>
            </div>

            <h1 class="hebat-course-title-main">${escapeHtml(c.title)}</h1>

            <div class="hebat-course-badges">
              ${c.courseCode ? `<span class="hebat-badge-item highlight">KODE: ${escapeHtml(c.courseCode)}</span>` : ''}
              <span class="hebat-badge-item">${escapeHtml(c.category || 'Mata Kuliah')}</span>
              <span class="hebat-badge-item">D4 Teknik Informatika UNAIR</span>
            </div>

            <div class="hebat-course-actions-bar">
              ${c.meetingLink ? `
                <a href="${c.meetingLink}" target="_blank" class="hebat-action-btn solid">
                  ${ICONS.video}
                  <span>Tautan Pertemuan Zoom</span>
                </a>
              ` : ''}
              ${c.contractLink ? `
                <a href="${c.contractLink}" class="hebat-action-btn ghost">
                  ${ICONS.doc}
                  <span>Kontrak Kuliah & Silabus</span>
                </a>
              ` : ''}
              <button id="btn-toggle-course-index" class="hebat-action-btn ${state.isCourseIndexOpen ? 'solid' : 'ghost'}" title="Buka/Tutup Indeks Materi">
                ${ICONS.list}
                <span>Indeks Materi (${c.sections.length})</span>
              </button>
              <button id="btn-toggle-classic-in-view" class="hebat-action-btn ghost">
                ${ICONS.building}
                <span>Tampilan Moodle Asli</span>
              </button>
            </div>
          </div>

          <!-- Floating Course Index Toggle (Left edge) -->
          <button id="hebat-floating-course-index-toggle" class="hebat-floating-drawer-toggle left ${state.isCourseIndexOpen ? 'hidden' : ''}" title="Buka Indeks Materi">
            ${ICONS.list}
            <span>Indeks Materi</span>
          </button>

          <!-- Course Workspace with Course Index Sidebar -->
          <div class="hebat-course-workspace ${state.isCourseIndexOpen ? 'index-open' : 'index-collapsed'}" id="hebat-course-workspace">
            
            <!-- LEFT: Course Index Sidebar -->
            <aside class="hebat-course-index-sidebar" id="hebat-course-index-sidebar" aria-label="Indeks Perkuliahan">
              <div class="hebat-index-sidebar-head">
                <div class="hebat-index-title-group">
                  <span class="hebat-index-label">Indeks Perkuliahan</span>
                  <span class="hebat-index-counter">${c.sections.length} Topik</span>
                </div>
                <button type="button" class="hebat-index-close-btn" id="btn-close-course-index" title="Sembunyikan indeks">${ICONS.arrowRight}</button>
              </div>

              <nav class="hebat-index-nav">
                ${c.sections.map((sec, sIdx) => `
                  <div class="hebat-index-section-group ${sIdx === 0 ? 'active' : ''}">
                    <a href="#${sec.id}" class="hebat-index-section-link" data-section-id="${sec.id}">
                      <span class="hebat-index-bullet"></span>
                      <span class="hebat-index-section-text">${escapeHtml(sec.title)}</span>
                      <span class="hebat-index-act-count">${sec.activities.length}</span>
                    </a>

                    ${sec.activities.length > 0 ? `
                      <div class="hebat-index-activities-sub">
                        ${sec.activities.map(act => {
                          let iconSvg = ICONS.doc;
                          if (act.type === 'assign') iconSvg = ICONS.pen;
                          if (act.type === 'quiz') iconSvg = ICONS.quiz;
                          if (act.type === 'url') iconSvg = ICONS.link;
                          if (act.type === 'forum') iconSvg = ICONS.forum;

                          return `
                            <a href="${act.url}" class="hebat-index-activity-subitem" title="${escapeHtml(act.title)}">
                              <span class="hebat-index-act-icon ${act.type}">${iconSvg}</span>
                              <span class="hebat-index-act-name">${escapeHtml(act.title)}</span>
                            </a>
                          `;
                        }).join('')}
                      </div>
                    ` : ''}
                  </div>
                `).join('')}
              </nav>
            </aside>

            <!-- RIGHT: Course Sections Syllabus -->
            <div class="hebat-course-content-main">
              <div class="hebat-sections-list">
                ${c.sections.length > 0 ? c.sections.map(sec => `
                  <section class="hebat-section-block" id="${sec.id}">
                    <div class="hebat-section-block-head">
                      <h2 class="hebat-section-block-title">${escapeHtml(sec.title)}</h2>
                      ${sec.summary ? `<p class="hebat-section-block-desc">${escapeHtml(sec.summary)}</p>` : ''}
                    </div>

                    <div class="hebat-activities-grid">
                      ${sec.activities.map(act => {
                        const iconClass = act.type;
                        let iconSvg = ICONS.doc;
                        if (act.type === 'assign') iconSvg = ICONS.pen;
                        if (act.type === 'quiz') iconSvg = ICONS.quiz;
                        if (act.type === 'url') iconSvg = ICONS.link;
                        if (act.type === 'forum') iconSvg = ICONS.forum;

                        return `
                          <a href="${act.url}" class="hebat-activity-item">
                            <div class="hebat-activity-left">
                              <div class="hebat-act-icon ${iconClass}">
                                ${iconSvg}
                              </div>
                              <div class="hebat-act-info">
                                <span class="hebat-act-title">${escapeHtml(act.title)}</span>
                                ${act.desc ? `<span class="hebat-act-desc">${escapeHtml(act.desc)}</span>` : ''}
                              </div>
                            </div>

                            <div class="hebat-act-right">
                              ${act.isCompleted ? `<span class="hebat-check-status" title="Selesai">${ICONS.check}</span>` : ''}
                              <span style="color:var(--color-muted); display:inline-flex;">${ICONS.arrowRight}</span>
                            </div>
                          </a>
                        `;
                      }).join('')}
                    </div>
                  </section>
                `).join('') : `
                  <div class="hebat-section-block" style="text-align:center; padding:3rem;">
                    <p style="font-family:var(--font-display); font-size:1.4rem; color:var(--color-ink);">Materi Kuliah</p>
                    <p style="color:var(--color-muted); font-size:0.9rem;">Seluruh pertemuan perkuliahan dapat diakses langsung melalui tombol di bawah.</p>
                    <button id="btn-toggle-classic-empty" class="hebat-action-btn solid" style="margin-top:1rem;">
                      Buka Tampilan Lengkap Moodle
                    </button>
                  </div>
                `}
              </div>
            </div>

          </div>

        </div>
      </main>
    `;
  }

  // =========================================================================
  // VIEW 4: ASSIGNMENT SUBMISSION VIEW (/mod/assign/view.php?id=...)
  // =========================================================================
  function renderAssignViewHTML() {
    const a = state.assignDetails || {
      title: 'Pengumpulan Tugas',
      courseName: 'Mata Kuliah',
      courseUrl: 'https://hebat.elearning.unair.ac.id/my/',
      instructions: '',
      isSubmitted: false,
      dueDate: 'Segera',
      timeRemaining: '',
      statusItems: [],
      hasNativeSubmit: true,
      submitBtnText: 'Kumpulkan Tugas'
    };

    return `
      ${renderMastheadHTML()}

      <main class="hebat-main-container">
        <div class="hebat-assign-view">
          
          <div class="hebat-assign-card">
            <div class="hebat-course-breadcrumb">
              <a href="${a.courseUrl}">← Kembali ke Mata Kuliah</a>
            </div>

            <!-- Status Banner -->
            <div class="hebat-assign-status-banner ${a.isSubmitted ? 'submitted' : 'pending'}">
              <div class="hebat-status-text">
                <span class="hebat-status-icon">${a.isSubmitted ? ICONS.check : ICONS.clock}</span>
                <span>${a.isSubmitted ? 'Tugas Telah Dikumpulkan' : 'Menunggu Pengumpulan Tugas'}</span>
              </div>
              ${a.timeRemaining ? `
                <span class="hebat-countdown-pill">${escapeHtml(a.timeRemaining)}</span>
              ` : ''}
            </div>

            <h1 class="hebat-assign-title">${escapeHtml(a.title)}</h1>

            <!-- Instructions -->
            ${a.instructions ? `
              <div class="hebat-instructions-box">
                <h3 style="font-family:var(--font-display); font-size:1.15rem; margin-top:0; margin-bottom:0.75rem; color:var(--color-ink);">Petunjuk & Instruksi Pengerjaan</h3>
                ${a.instructions}
              </div>
            ` : ''}

            <!-- Specimen Table -->
            <table class="hebat-specimen-table">
              <tbody>
                ${a.statusItems.map(item => `
                  <tr>
                    <th>${escapeHtml(item.label)}</th>
                    <td>${item.htmlVal || escapeHtml(item.val)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <!-- Submit Action Area -->
            <div class="hebat-submit-action-area">
              <button id="btn-trigger-moodle-submit" class="hebat-btn-submit-hero">
                ${ICONS.pen}
                <span>${escapeHtml(a.submitBtnText || 'Kumpulkan Tugas')}</span>
              </button>
              <p class="hebat-submit-hint">
                Formulir pengunggahan berkas terintegrasi langsung dengan server resmi Moodle UNAIR.
              </p>
            </div>

          </div>

        </div>
      </main>
    `;
  }

  // =========================================================================
  // VIEW 5: EDIT SUBMISSION / UPLOAD FORM VIEW (/mod/assign/view.php?id=...&action=editsubmission)
  // =========================================================================
  function renderEditSubmissionViewHTML() {
    const d = state.editSubmissionDetails || {
      assignTitle: 'Praktikum / Tugas',
      courseTitle: 'Mata Kuliah',
      courseCode: '',
      category: 'Semester Aktif',
      courseUrl: 'https://hebat.elearning.unair.ac.id/my/',
      assignUrl: '#',
      instructions: '',
      fileRestrictions: '',
      acceptedTypes: ''
    };

    return `
      ${renderMastheadHTML()}

      <main class="hebat-main-container">
        <div class="hebat-assign-view">
          
          <div class="hebat-assign-card hebat-editor-card">
            <div class="hebat-course-breadcrumb">
              <a href="${d.assignUrl}">← Kembali ke Halaman Penugasan</a>
            </div>

            <!-- Status Indicator -->
            <div class="hebat-assign-status-banner pending">
              <div class="hebat-status-text">
                <span class="hebat-status-icon">${ICONS.pen}</span>
                <span>Meja Pengunggahan & Penyerahan Berkas</span>
              </div>
              <span class="hebat-countdown-pill">Formulir Pengumpulan Aktif</span>
            </div>

            <!-- Header Info -->
            <div class="hebat-course-badges">
              ${d.courseCode ? `<span class="hebat-badge-item highlight">KODE: ${escapeHtml(d.courseCode)}</span>` : ''}
              <span class="hebat-badge-item">${escapeHtml(d.category)}</span>
              <span class="hebat-badge-item">${escapeHtml(d.courseTitle)}</span>
            </div>

            <h1 class="hebat-assign-title">${escapeHtml(d.assignTitle)}</h1>
            <p class="hebat-assign-subtitle">Pengunggahan Berkas Tugas Mahasiswa</p>

            <!-- Instructions Box (if any) -->
            ${d.instructions ? `
              <div class="hebat-instructions-box">
                <h3 style="font-family:var(--font-display); font-size:1.15rem; margin-top:0; margin-bottom:0.75rem; color:var(--color-ink);">Petunjuk & Ketentuan Tugas</h3>
                ${d.instructions}
              </div>
            ` : ''}

            <!-- Requirements Strip -->
            ${(d.fileRestrictions || d.acceptedTypes) ? `
              <div class="hebat-requirements-strip">
                ${d.fileRestrictions ? `
                  <div class="hebat-req-item">
                    <span class="hebat-req-icon">${ICONS.doc}</span>
                    <span class="hebat-req-text">${escapeHtml(d.fileRestrictions)}</span>
                  </div>
                ` : ''}
                ${d.acceptedTypes ? `
                  <div class="hebat-req-item">
                    <span class="hebat-req-icon">${ICONS.check}</span>
                    <span class="hebat-req-text">${escapeHtml(d.acceptedTypes)}</span>
                  </div>
                ` : ''}
              </div>
            ` : ''}

            <!-- Native Moodle Form Mount Slot -->
            <div class="hebat-submission-form-container" id="hebat-submission-form-slot">
              <!-- Moodle's native #mform1 will be cleanly adopted here -->
            </div>

            <!-- Security & Platform Footer Note -->
            <div class="hebat-submit-hint" style="text-align: center; margin-top: 2rem; padding-top: 1rem; border-top: 1px solid var(--color-rule);">
              Pengunggahan berkas dan penyimpanan tugas diverifikasi langsung oleh sistem resmi HEBAT UNAIR.
            </div>

          </div>

        </div>
      </main>
    `;
  }

  // =========================================================================
  // VIEW 6: USER PUBLIC PROFILE (/user/profile.php)
  // =========================================================================
  function renderProfileViewHTML() {
    const p = state.profileDetails || {
      name: state.userData?.name || 'Mahasiswa UNAIR',
      nim: state.userData?.nim || '-',
      avatarUrl: state.userData?.avatarUrl || '',
      email: state.userData?.email || 'mahasiswa@vokasi.unair.ac.id',
      city: 'Surabaya',
      country: 'Indonesia',
      department: 'D4 Teknik Informatika · Fakultas Vokasi',
      firstAccess: 'Senin, 19 Agustus 2024, 08:00 WIB',
      lastAccess: 'Hari ini (Aktif)',
      editProfileUrl: state.userData?.editProfileUrl || 'https://hebat.elearning.unair.ac.id/user/edit.php',
      enrolledCourses: []
    };

    const enrolled = p.enrolledCourses && p.enrolledCourses.length > 0 ? p.enrolledCourses : state.courses;

    return `
      ${renderMastheadHTML()}

      <main class="hebat-main-container">
        <div class="hebat-profile-view">
          
          <!-- Profile Hero Card -->
          <div class="hebat-profile-hero-card">
            <div class="hebat-course-breadcrumb">
              <a href="https://hebat.elearning.unair.ac.id/my/">Beranda</a>
              <span>/</span>
              <span>Profil Mahasiswa</span>
            </div>

            <div class="hebat-profile-hero-main">
              <div class="hebat-profile-avatar-wrap">
                ${p.avatarUrl 
                  ? `<img src="${p.avatarUrl}" class="hebat-profile-avatar-large" alt="Foto Profil" />`
                  : `<div class="hebat-profile-avatar-fallback">${getInitials(p.name)}</div>`
                }
              </div>

              <div class="hebat-profile-hero-info">
                <div class="hebat-profile-tags">
                  <span class="hebat-badge-item highlight">NIM: ${escapeHtml(p.nim)}</span>
                  <span class="hebat-badge-item">${escapeHtml(p.department)}</span>
                  <span class="hebat-badge-item">Mahasiswa Aktif</span>
                </div>

                <h1 class="hebat-profile-fullname">${escapeHtml(p.name)}</h1>
                <p class="hebat-profile-subtitle">Universitas Airlangga &middot; Fakultas Vokasi &middot; Departemen Teknik</p>

                <div class="hebat-profile-actions">
                  <a href="${p.editProfileUrl}" class="hebat-action-btn solid">
                    ${ICONS.pen}
                    <span>Edit Profil Saya</span>
                  </a>
                  <a href="https://hebat.elearning.unair.ac.id/grade/report/overview/index.php" class="hebat-action-btn ghost">
                    ${ICONS.graduation}
                    <span>Lihat Transkrip Nilai</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <!-- Bento Details Grid -->
          <div class="hebat-profile-grid">
            
            <!-- Left Col: User Information & Details -->
            <div class="hebat-profile-col">
              <div class="hebat-widget">
                <div class="hebat-widget-head">
                  <h2 class="hebat-widget-title">Informasi Akun & Kontak</h2>
                </div>

                <div class="hebat-specimen-table-wrap">
                  <table class="hebat-specimen-table">
                    <tbody>
                      <tr>
                        <th>NIM Mahasiswa</th>
                        <td>${escapeHtml(p.nim)}</td>
                      </tr>
                      <tr>
                        <th>Email Kampus</th>
                        <td><a href="mailto:${escapeHtml(p.email)}" style="color:var(--color-accent); text-decoration:none; font-weight:600;">${escapeHtml(p.email)}</a></td>
                      </tr>
                      <tr>
                        <th>Kota / Domisili</th>
                        <td>${escapeHtml(p.city)}, ${escapeHtml(p.country)}</td>
                      </tr>
                      <tr>
                        <th>Program Studi</th>
                        <td>${escapeHtml(p.department)}</td>
                      </tr>
                      <tr>
                        <th>Akses Pertama Kali</th>
                        <td>${escapeHtml(p.firstAccess)}</td>
                      </tr>
                      <tr>
                        <th>Aktivitas Terakhir</th>
                        <td>${escapeHtml(p.lastAccess)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <!-- Academic Links -->
              <div class="hebat-widget" style="margin-top: 1.5rem;">
                <div class="hebat-widget-head">
                  <h2 class="hebat-widget-title">Laporan & Catatan Pembelajaran</h2>
                </div>
                <div class="hebat-portals-grid" style="grid-template-columns: repeat(2, 1fr);">
                  <a href="https://hebat.elearning.unair.ac.id/report/outline/user.php" class="hebat-portal-item">
                    ${ICONS.doc}
                    <span>Laporan Ringkas</span>
                  </a>
                  <a href="https://hebat.elearning.unair.ac.id/report/log/user.php" class="hebat-portal-item">
                    ${ICONS.clock}
                    <span>Catatan Log Hari Ini</span>
                  </a>
                  <a href="https://hebat.elearning.unair.ac.id/user/files.php" class="hebat-portal-item">
                    ${ICONS.book}
                    <span>Berkas Pribadi</span>
                  </a>
                  <a href="https://cybercampus.unair.ac.id" target="_blank" class="hebat-portal-item">
                    ${ICONS.graduation}
                    <span>Cybercampus</span>
                  </a>
                </div>
              </div>
            </div>

            <!-- Right Col: Enrolled Courses List -->
            <div class="hebat-profile-col">
              <div class="hebat-widget">
                <div class="hebat-widget-head">
                  <h2 class="hebat-widget-title">Mata Kuliah Terdaftar (${enrolled.length})</h2>
                </div>

                <div class="hebat-profile-courses-list">
                  ${enrolled.map(c => `
                    <a href="${c.url}" class="hebat-profile-course-item">
                      <div class="hebat-profile-course-icon">
                        ${ICONS.book}
                      </div>
                      <div class="hebat-profile-course-text">
                        <span class="hebat-profile-course-title">${escapeHtml(c.title)}</span>
                        ${c.category ? `<span class="hebat-profile-course-sem">${escapeHtml(c.category)}</span>` : ''}
                      </div>
                      <span class="hebat-profile-course-arrow">${ICONS.arrowRight}</span>
                    </a>
                  `).join('')}
                </div>
              </div>
            </div>

          </div>

        </div>
      </main>
    `;
  }

  // =========================================================================
  // VIEW 7: USER EDIT PROFILE FORM (/user/edit.php)
  // =========================================================================
  function renderEditProfileViewHTML() {
    const ep = state.editProfileDetails || {
      profileUrl: 'https://hebat.elearning.unair.ac.id/user/profile.php',
      hasNativeForm: true
    };

    const studentName = state.userData?.name || 'Mahasiswa UNAIR';

    return `
      ${renderMastheadHTML()}

      <main class="hebat-main-container">
        <div class="hebat-assign-view">
          
          <div class="hebat-assign-card hebat-editor-card">
            <div class="hebat-course-breadcrumb">
              <a href="${ep.profileUrl}">← Kembali ke Profil Mahasiswa</a>
            </div>

            <!-- Status Banner -->
            <div class="hebat-assign-status-banner pending">
              <div class="hebat-status-text">
                <span class="hebat-status-icon">${ICONS.pen}</span>
                <span>Pengaturan Profil Akun HEBAT UNAIR</span>
              </div>
              <span class="hebat-countdown-pill">Formulir Edit Profil Aktif</span>
            </div>

            <h1 class="hebat-assign-title">Edit Profil: ${escapeHtml(studentName)}</h1>
            <p class="hebat-assign-subtitle">Perbarui data identitas pribadi, foto profil, dan deskripsi publik.</p>

            <!-- Instructions Strip -->
            <div class="hebat-instructions-box" style="margin-bottom: 1.5rem;">
              <p style="margin: 0; font-size: 0.9rem; line-height: 1.5; color: var(--color-ink-2);">
                Pastikan nama dan alamat email sesuai dengan data resmi pada Cybercampus UNAIR. Foto profil yang diunggah disarankan menggunakan pasfoto formal almamater dengan format .jpg atau .png.
              </p>
            </div>

            <!-- Native Moodle Profile Form Mount Slot -->
            <div class="hebat-submission-form-container" id="hebat-profile-form-slot">
              <!-- Moodle's native #mform1 will be adopted here -->
            </div>

            <!-- Footer note -->
            <div class="hebat-submit-hint" style="text-align: center; margin-top: 2rem; padding-top: 1rem; border-top: 1px solid var(--color-rule);">
              Perubahan profil akan disimpan langsung ke database resmi e-learning Universitas Airlangga.
            </div>

          </div>

        </div>
      </main>
    `;
  }

  // =========================================================================
  // SUB-RENDER HELPERS
  // =========================================================================
  function renderFilterPillsHTML() {
    const visibleCourses = getVisibleCourses();
    const hiddenCourses = getHiddenCourses();
    const starredCourses = getStarredCourses();

    const semesters = new Map();
    visibleCourses.forEach(c => {
      if (c.semester) {
        semesters.set(c.semester, (semesters.get(c.semester) || 0) + 1);
      }
    });

    let pills = `
      <button type="button" class="hebat-pill ${state.selectedCategory === 'all' ? 'active' : ''}" data-cat="all">
        Semua (${visibleCourses.length})
      </button>
    `;

    Array.from(semesters.keys()).sort().reverse().forEach(sem => {
      const count = semesters.get(sem);
      const isAktif = sem.includes('2026') ? ' (Aktif)' : '';
      pills += `
        <button type="button" class="hebat-pill ${state.selectedCategory === sem ? 'active' : ''}" data-cat="${escapeHtml(sem)}">
          ${escapeHtml(sem)} (${count})${isAktif}
        </button>
      `;
    });

    if (starredCourses.length > 0) {
      pills += `
        <button type="button" class="hebat-pill ${state.selectedCategory === 'starred' ? 'active' : ''}" data-cat="starred">
          Berbintang (${starredCourses.length})
        </button>
      `;
    }

    if (hiddenCourses.length > 0) {
      pills += `
        <button type="button" class="hebat-pill ${state.selectedCategory === 'hidden' ? 'active' : ''}" data-cat="hidden">
          Disembunyikan (${hiddenCourses.length})
        </button>
      `;
    }

    return pills;
  }

  function renderCoursesCards(courseList, isHiddenView = false, isCompact = false) {
    if (!courseList || courseList.length === 0) {
      let emptyMsg = "Tidak ada mata kuliah yang ditemukan.";
      if (state.selectedCategory === 'hidden') {
        emptyMsg = "Tidak ada mata kuliah yang disembunyikan. Seluruh mata kuliah aktif ditampilkan di beranda.";
      } else if (state.selectedCategory === 'starred') {
        emptyMsg = "Belum ada mata kuliah berbintang. Klik ikon bintang pada kartu mata kuliah untuk menyematkannya.";
      }
      return `
        <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: var(--color-muted);">
          <p style="font-family: var(--font-display); font-size: 1.15rem; margin: 0;">${emptyMsg}</p>
        </div>
      `;
    }

    const hiddenIds = state.hiddenCourseIds || [];
    const unhiddenIds = state.unhiddenCourseIds || [];
    const starredIds = state.starredCourseIds || [];

    return courseList.map(course => {
      const isHidden = unhiddenIds.includes(course.id) ? false : (hiddenIds.includes(course.id) || Boolean(course.isHidden));
      const isStarred = Boolean(course.isStarred || starredIds.includes(course.id));

      const bannerStyle = course.imageUrl 
        ? `background-image: url('${course.imageUrl}'); background-size: cover;` 
        : `background: ${course.fallbackGradient};`;

      const progressVal = course.progress !== null ? course.progress : 75;

      return `
        <div class="hebat-specimen-card ${isCompact ? 'compact' : ''} ${isHidden ? 'is-hidden-course' : ''}" data-url="${course.url}">
          <div class="hebat-card-band" style="${bannerStyle}">
            <div class="hebat-card-band-left">
              <span class="hebat-specimen-tag">${escapeHtml(course.category || 'Mata Kuliah')}</span>
              ${course.courseCode ? `<span class="hebat-specimen-tag code">${escapeHtml(course.courseCode)}</span>` : ''}
              ${isHidden ? `<span class="hebat-hidden-pill">Disembunyikan</span>` : ''}
            </div>

            <div class="hebat-card-actions">
              <!-- Star Toggle Button -->
              <button type="button" class="hebat-card-action-btn star-btn ${isStarred ? 'starred' : ''}" 
                data-action="star" data-course-id="${course.id}" 
                title="${isStarred ? 'Hapus dari daftar berbintang' : 'Tandai sebagai berbintang'}">
                ${isStarred ? ICONS.starFilled : ICONS.star}
              </button>

              <!-- 3-Dots Action Menu -->
              <div class="hebat-card-menu-wrap">
                <button type="button" class="hebat-card-action-btn menu-btn" 
                  data-action="toggle-menu" data-course-id="${course.id}" 
                  title="Pilihan tindakan mata kuliah">
                  ${ICONS.more}
                </button>

                <div class="hebat-card-dropdown" id="menu-${course.id}">
                  <button type="button" class="hebat-card-dropdown-item" data-action="star" data-course-id="${course.id}">
                    ${isStarred ? ICONS.starFilled : ICONS.star}
                    <span>${isStarred ? 'Hapus Bintang' : 'Beri Bintang'}</span>
                  </button>
                  <button type="button" class="hebat-card-dropdown-item" data-action="${isHidden ? 'restore' : 'hide'}" data-course-id="${course.id}">
                    ${isHidden ? ICONS.eye : ICONS.eyeOff}
                    <span>${isHidden ? 'Kembalikan ke Tampilan' : 'Sembunyikan dari Tampilan'}</span>
                  </button>
                  <a href="${course.url}" class="hebat-card-dropdown-item" target="_blank">
                    ${ICONS.link}
                    <span>Buka Ruang Kuliah</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div class="hebat-card-content">
            <a href="${course.url}" class="hebat-card-title-link">
              <h3 class="hebat-card-title" title="${escapeHtml(course.title)}">${escapeHtml(course.title)}</h3>
            </a>

            ${isCompact ? '' : `
              <div class="hebat-card-instructor">
                ${ICONS.user}
                <span>${escapeHtml(course.instructors)}</span>
              </div>
            `}

            ${isHidden ? `
              <div class="hebat-restore-strip">
                <span class="hebat-restore-hint">Mata kuliah semester lampau (tidak aktif).</span>
                <button type="button" class="hebat-card-restore-btn" data-action="restore" data-course-id="${course.id}">
                  ${ICONS.refresh}
                  <span>Kembalikan ke Tampilan</span>
                </button>
              </div>
            ` : (isCompact ? `
              <div class="hebat-card-compact-footer">
                <span class="hebat-card-footer-meta">${escapeHtml(course.category || 'Mata Kuliah Aktif')}</span>
                <span class="hebat-card-enter-action">
                  <span>Buka Ruang Kuliah</span>
                  ${ICONS.arrowRight}
                </span>
              </div>
            ` : `
              <div class="hebat-progress-wrap">
                <div class="hebat-progress-meta">
                  <span>Progres Belajar</span>
                  <span>${progressVal}%</span>
                </div>
                <div class="hebat-progress-track">
                  <div class="hebat-progress-bar" style="width: ${progressVal}%;"></div>
                </div>
              </div>
            `)}
          </div>
        </div>
      `;
    }).join('');
  }

  function renderFilteredCoursesHTML() {
    const query = state.searchQuery.toLowerCase().trim();
    let baseList = [];
    let isHiddenView = false;

    if (state.selectedCategory === 'hidden') {
      baseList = getHiddenCourses();
      isHiddenView = true;
    } else if (state.selectedCategory === 'starred') {
      baseList = getStarredCourses();
    } else if (state.selectedCategory === 'all') {
      baseList = getVisibleCourses();
    } else {
      baseList = getVisibleCourses().filter(c => c.semester === state.selectedCategory || c.category.includes(state.selectedCategory));
    }

    const filtered = baseList.filter(c => {
      if (!query) return true;
      return c.title.toLowerCase().includes(query) || 
        (c.courseCode && c.courseCode.toLowerCase().includes(query)) ||
        (c.fullRawTitle && c.fullRawTitle.toLowerCase().includes(query)) ||
        (c.semester && c.semester.toLowerCase().includes(query));
    });

    return renderCoursesCards(filtered, isHiddenView, false);
  }

  // =========================================================================
  // CALENDAR WIDGET RENDERER
  // =========================================================================
  function renderCalendarWidgetHTML() {
    const year = state.calendarYear;
    const month = state.calendarMonth; // 0-indexed
    const monthName = INDO_MONTH_NAMES[month] || 'Bulan';

    const allEvents = getAllCombinedEvents();
    const calendarDays = buildMonthCalendar(year, month, allEvents);

    // Selected Day Agenda
    const selectedDay = state.calendarSelectedDay;
    const selectedDayEvents = allEvents.filter(e => {
      if (e.day === selectedDay && (e.month === undefined || e.month === month)) return true;
      if (e.formattedDate && e.formattedDate.includes(`${selectedDay} `)) return true;
      return false;
    });

    return `
      <div class="hebat-calendar-card" id="hebat-dashboard-calendar">
        <div class="hebat-cal-header">
          <div class="hebat-cal-header-left">
            <span class="hebat-cal-header-icon">${ICONS.calendar}</span>
            <div class="hebat-cal-header-text">
              <h2 class="hebat-cal-title">Kalender Tugas &amp; Agenda Perkuliahan</h2>
              <span class="hebat-cal-subtitle">${monthName} ${year}</span>
            </div>
          </div>
          <div class="hebat-cal-nav-group">
            <button type="button" class="hebat-cal-nav-btn" id="btn-cal-prev" title="Bulan Sebelumnya">
              ${ICONS.chevronLeft}
            </button>
            <button type="button" class="hebat-cal-today-btn" id="btn-cal-today" title="Lompat ke hari ini">
              Hari Ini
            </button>
            <button type="button" class="hebat-cal-nav-btn" id="btn-cal-next" title="Bulan Berikutnya">
              ${ICONS.chevronRight}
            </button>
          </div>
        </div>

        <div class="hebat-cal-grid-wrapper">
          <div class="hebat-cal-weekdays">
            <span>Sen</span>
            <span>Sel</span>
            <span>Rab</span>
            <span>Kam</span>
            <span>Jum</span>
            <span>Sab</span>
            <span>Min</span>
          </div>

          <div class="hebat-cal-days">
            ${calendarDays.map(cell => {
              const hasEvents = cell.events && cell.events.length > 0;
              const hasUrgent = hasEvents && cell.events.some(e => !isEventCompleted(e) && !isEventSkipped(e) && (e.urgency === 'urgent' || e.urgency === 'overdue'));
              const allDoneOrSkipped = hasEvents && cell.events.every(e => isEventCompleted(e) || isEventSkipped(e));

              let dotClass = '';
              if (hasEvents) {
                if (allDoneOrSkipped) {
                  dotClass = 'done';
                } else if (hasUrgent) {
                  dotClass = 'urgent';
                } else {
                  dotClass = 'upcoming';
                }
              }

              return `
                <div class="hebat-cal-cell ${cell.isCurrentMonth ? 'current-month' : 'other-month'} ${cell.isToday ? 'is-today' : ''} ${cell.isSelected ? 'is-selected' : ''} ${hasEvents ? 'has-events' : ''}" 
                  data-cal-day="${cell.day}" 
                  data-cal-month="${cell.month}" 
                  data-cal-year="${cell.year}"
                  data-is-current="${cell.isCurrentMonth ? 'true' : 'false'}">
                  <span class="hebat-cal-day-num">${cell.day}</span>
                  ${hasEvents ? `
                    <div class="hebat-cal-dots">
                      <span class="hebat-cal-dot ${dotClass}" title="${cell.events.length} kegiatan / tugas"></span>
                      ${cell.events.length > 1 ? `<span class="hebat-cal-count-badge">${cell.events.length}</span>` : ''}
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Selected Day Detail Drawer -->
        <div class="hebat-cal-drawer">
          <div class="hebat-cal-drawer-head">
            <span class="hebat-cal-drawer-tag">Agenda Tanggal ${selectedDay} ${monthName} ${year}</span>
            <span class="hebat-cal-drawer-count">${selectedDayEvents.length} Kegiatan Terjadwal</span>
          </div>

          <div class="hebat-cal-drawer-body">
            ${selectedDayEvents.length === 0 ? `
              <div class="hebat-cal-empty-drawer">
                <span class="hebat-cal-empty-icon">${ICONS.check}</span>
                <p>Tidak ada tenggat waktu atau agenda perkuliahan khusus pada tanggal ${selectedDay} ${monthName}.</p>
              </div>
            ` : `
              <div class="hebat-cal-event-list">
                ${selectedDayEvents.map(evt => {
                  const key = getEventKey(evt);
                  const isDone = isEventCompleted(evt);
                  const isSkip = isEventSkipped(evt);
                  const displayDate = evt.formattedDate || evt.rawDate || `${selectedDay} ${monthName}`;

                  return `
                    <div class="hebat-cal-event-card ${isDone ? 'completed' : ''} ${isSkip ? 'skipped' : ''}">
                      <div class="hebat-cal-event-left">
                        <span class="hebat-cal-event-type-icon ${evt.type === 'quiz' ? 'quiz' : 'assign'}">
                          ${evt.type === 'quiz' ? ICONS.quiz : ICONS.pen}
                        </span>
                        <div class="hebat-cal-event-info">
                          <a href="${evt.url}" class="hebat-cal-event-title ${isDone ? 'title-done' : ''}">
                            ${escapeHtml(evt.title)}
                          </a>
                          <span class="hebat-cal-event-meta">
                            ${escapeHtml(evt.courseName || 'Perkuliahan')} &middot; ${escapeHtml(displayDate)}
                          </span>
                        </div>
                      </div>

                      <div class="hebat-cal-event-actions">
                        ${isDone ? `
                          <span class="hebat-deadline-chip completed">✓ Sudah Submit</span>
                        ` : (isSkip ? `
                          <span class="hebat-deadline-chip skipped">⊘ Dilewati</span>
                        ` : (evt.badgeText ? `
                          <span class="hebat-deadline-chip ${evt.urgency || 'normal'}">${escapeHtml(evt.badgeText)}</span>
                        ` : ''))}

                        <button type="button" 
                          class="hebat-deadline-action-btn done-btn ${isDone ? 'active' : ''}" 
                          data-action="toggle-done" 
                          data-event-key="${escapeHtml(key)}"
                          title="${isDone ? 'Batalkan tanda submit' : 'Tandai sudah submit tugas ini'}">
                          ${ICONS.checkCircle}
                          <span>${isDone ? 'Sudah Submit' : 'Selesai'}</span>
                        </button>

                        <button type="button" 
                          class="hebat-deadline-action-btn skip-btn ${isSkip ? 'active' : ''}" 
                          data-action="toggle-skip" 
                          data-event-key="${escapeHtml(key)}"
                          title="${isSkip ? 'Batalkan lewati' : 'Lewati tugas (misal: disubmit ketua kelompok)'}">
                          ${ICONS.skip}
                          <span>${isSkip ? 'Dilewati' : 'Lewati'}</span>
                        </button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // DEADLINES & AGENDA WIDGET RENDERER
  // =========================================================================
  function renderDeadlinesHTML() {
    const allEvents = getAllCombinedEvents();
    if (allEvents.length === 0) {
      return `
        <div style="text-align: center; padding: 2.5rem 1rem; color: var(--color-muted);">
          <p style="font-size: 0.88rem; font-weight: 500; margin: 0;">Tidak ada tugas atau agenda perkuliahan yang tertunda.</p>
        </div>
      `;
    }

    const pendingEvents = allEvents.filter(e => !isEventCompleted(e) && !isEventSkipped(e));
    const doneOrSkippedEvents = allEvents.filter(e => isEventCompleted(e) || isEventSkipped(e));

    let displayEvents = allEvents;
    if (state.deadlineFilter === 'pending') {
      displayEvents = pendingEvents;
    } else if (state.deadlineFilter === 'done_skipped') {
      displayEvents = doneOrSkippedEvents;
    }

    // Filter tabs
    const filterHeader = `
      <div class="hebat-deadlines-filter-bar">
        <button type="button" class="hebat-dl-tab ${state.deadlineFilter === 'pending' ? 'active' : ''}" data-dl-filter="pending">
          Aktif (${pendingEvents.length})
        </button>
        <button type="button" class="hebat-dl-tab ${state.deadlineFilter === 'all' ? 'active' : ''}" data-dl-filter="all">
          Semua (${allEvents.length})
        </button>
        <button type="button" class="hebat-dl-tab ${state.deadlineFilter === 'done_skipped' ? 'active' : ''}" data-dl-filter="done_skipped">
          Selesai / Skip (${doneOrSkippedEvents.length})
        </button>
      </div>
    `;

    if (displayEvents.length === 0) {
      return `
        ${filterHeader}
        <div class="hebat-dl-empty-state">
          <span class="hebat-dl-empty-icon">${ICONS.check}</span>
          <p>Semua tugas pada kategori ini sudah selesai atau dilewati.</p>
        </div>
      `;
    }

    const listHtml = displayEvents.map(event => {
      const key = getEventKey(event);
      const isDone = isEventCompleted(event);
      const isSkip = isEventSkipped(event);

      let urgencyClass = event.urgency === 'urgent' ? 'urgent' : (event.urgency === 'warning' ? 'warning' : (event.urgency === 'overdue' ? 'overdue' : 'normal'));
      if (isDone) urgencyClass = 'completed';
      if (isSkip) urgencyClass = 'skipped';

      const displayDate = event.formattedDate || event.rawDate;

      let badgeHtml = '';
      if (isDone) {
        badgeHtml = `<span class="hebat-deadline-chip completed">✓ Sudah Submit</span>`;
      } else if (isSkip) {
        badgeHtml = `<span class="hebat-deadline-chip skipped">⊘ Dilewati</span>`;
      } else {
        badgeHtml = `<span class="hebat-deadline-chip ${urgencyClass}">${escapeHtml(event.badgeText)}</span>`;
      }

      return `
        <div class="hebat-deadline-card ${urgencyClass}" data-url="${event.url}">
          <div class="hebat-deadline-top">
            <a href="${event.url}" class="hebat-deadline-title-link">
              <span class="hebat-deadline-title ${isDone ? 'title-done' : ''}">${escapeHtml(event.title)}</span>
            </a>
            ${badgeHtml}
          </div>
          <span class="hebat-deadline-sub">${escapeHtml(event.courseName)} &middot; ${escapeHtml(displayDate)}</span>

          <!-- Quick Action Buttons: Done (✓) and Skip (⊘) -->
          <div class="hebat-deadline-actions">
            <button type="button" 
              class="hebat-deadline-action-btn done-btn ${isDone ? 'active' : ''}" 
              data-action="toggle-done" 
              data-event-key="${escapeHtml(key)}"
              title="${isDone ? 'Batalkan tanda submit' : 'Tandai sudah submit tugas ini'}">
              ${ICONS.checkCircle}
              <span>${isDone ? 'Sudah Submit' : 'Tandai Selesai'}</span>
            </button>

            <button type="button" 
              class="hebat-deadline-action-btn skip-btn ${isSkip ? 'active' : ''}" 
              data-action="toggle-skip" 
              data-event-key="${escapeHtml(key)}"
              title="${isSkip ? 'Batalkan lewati' : 'Lewati tugas (misal: disubmit ketua kelompok)'}">
              ${ICONS.skip}
              <span>${isSkip ? 'Dilewati' : 'Lewati'}</span>
            </button>
          </div>
        </div>
      `;
    }).join('');

    return `${filterHeader}<div class="hebat-deadlines-items">${listHtml}</div>`;
  }

  function renderRecentItemsHTML() {
    if (!state.recentItems || state.recentItems.length === 0) return '';
    return state.recentItems.slice(0, 5).map(item => {
      let icon = ICONS.doc;
      if (item.type === 'assign') icon = ICONS.pen;
      if (item.type === 'quiz') icon = ICONS.quiz;
      if (item.type === 'url') icon = ICONS.link;
      if (item.type === 'forum') icon = ICONS.forum;

      return `
        <a href="${item.url}" class="hebat-recent-item-card">
          <div class="hebat-recent-icon ${item.type}">
            ${icon}
          </div>
          <div class="hebat-recent-info">
            <span class="hebat-recent-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</span>
            ${item.courseName ? `<span class="hebat-recent-course">${escapeHtml(item.courseName)}</span>` : ''}
          </div>
          <span class="hebat-recent-arrow">${ICONS.arrowRight}</span>
        </a>
      `;
    }).join('');
  }

  function switchTab(tabName) {
    state.activeTab = tabName;

    const btnDashboard = document.getElementById('tab-btn-dashboard');
    const btnMyCourses = document.getElementById('tab-btn-mycourses');
    if (btnDashboard) btnDashboard.classList.toggle('active', tabName === 'dashboard');
    if (btnMyCourses) btnMyCourses.classList.toggle('active', tabName === 'mycourses');

    const paneDashboard = document.getElementById('pane-dashboard');
    const paneMyCourses = document.getElementById('pane-mycourses');
    if (paneDashboard) paneDashboard.classList.toggle('active', tabName === 'dashboard');
    if (paneMyCourses) paneMyCourses.classList.toggle('active', tabName === 'mycourses');
  }

  // =========================================================================
  // FLOATING TOGGLE SWITCH
  // =========================================================================
  function renderFloatingToggle() {
    let btn = document.getElementById('hebat-floating-toggle');
    if (!btn) {
      btn = document.createElement('div');
      btn.id = 'hebat-floating-toggle';
      document.body.appendChild(btn);
    }

    updateFloatingToggleButton(btn);

    btn.onclick = () => {
      state.modernMode = !state.modernMode;
      saveSetting('modernMode', state.modernMode);

      if (state.modernMode) {
        renderCurrentView();
        applyTheme(state.theme);
      } else {
        if (state.pageType === 'editsubmission') {
          restoreNativeSubmissionForm();
        }
        if (state.pageType === 'editprofile') {
          restoreNativeProfileForm();
        }
        document.body.classList.remove('hebat-modern-active');
        document.body.classList.remove('hebat-garden-overlay');
        const app = document.getElementById('hebat-modern-app');
        if (app) app.remove();
      }

      updateFloatingToggleButton(btn);
    };
  }

  function updateFloatingToggleButton(btn) {
    if (state.modernMode) {
      btn.innerHTML = `
        <span class="hebat-toggle-indicator"></span>
        <span>Mode Modern (Aktif)</span>
      `;
      btn.title = "Beralih ke tampilan antarmuka Moodle klasik";
    } else {
      btn.innerHTML = `
        <span class="hebat-toggle-indicator" style="background:#e09f3e; box-shadow:0 0 8px #e09f3e;"></span>
        <span>Aktifkan Mode Modern</span>
      `;
      btn.title = "Beralih ke tampilan antarmuka Modern Garden";
    }
  }

  // =========================================================================
  // EVENT LISTENERS
  // =========================================================================
  function attachEventListeners() {
    const btnDashboard = document.getElementById('tab-btn-dashboard');
    const btnMyCourses = document.getElementById('tab-btn-mycourses');
    const btnGotoMyCourses = document.getElementById('btn-goto-mycourses');

    if (btnDashboard) {
      btnDashboard.onclick = (e) => {
        if (window.location.pathname.includes('/my/courses.php') || state.pageType !== 'dashboard') {
          // Navigasi URL normal jika berada di luar Dashboard
          return true;
        }
        e.preventDefault();
        switchTab('dashboard');
      };
    }

    if (btnMyCourses) {
      btnMyCourses.onclick = (e) => {
        if (state.pageType !== 'dashboard') {
          return true;
        }
        e.preventDefault();
        switchTab('mycourses');
      };
    }

    if (btnGotoMyCourses) {
      btnGotoMyCourses.onclick = () => switchTab('mycourses');
    }

    // Search Input
    const searchInput = document.getElementById('mycourses-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        const container = document.getElementById('mycourses-container');
        if (container) container.innerHTML = renderFilteredCoursesHTML();
      });
    }

    // Category Filter Pills
    attachFilterPillListeners();

    // View Mode Toggle (Grid / List)
    const btnGrid = document.getElementById('btn-view-grid');
    const btnList = document.getElementById('btn-view-list');
    const container = document.getElementById('mycourses-container');

    if (btnGrid && btnList && container) {
      btnGrid.onclick = () => {
        state.viewMode = 'grid';
        saveSetting('viewMode', 'grid');
        btnGrid.classList.add('active');
        btnList.classList.remove('active');
        container.classList.remove('list-view');
      };

      btnList.onclick = () => {
        state.viewMode = 'list';
        saveSetting('viewMode', 'list');
        btnList.classList.add('active');
        btnGrid.classList.remove('active');
        container.classList.add('list-view');
      };
    }

    // Theme Toggle
    const themeBtn = document.getElementById('hebat-theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        state.theme = (state.theme === 'light') ? 'dark' : 'light';
        saveSetting('theme', state.theme);
        applyTheme(state.theme);
        themeBtn.innerHTML = state.theme === 'dark' ? ICONS.sun : ICONS.moon;
      });
    }

    // Course view button: Toggle to classic Moodle
    const btnClassicView = document.getElementById('btn-toggle-classic-in-view');
    const btnClassicEmpty = document.getElementById('btn-toggle-classic-empty');
    if (btnClassicView) {
      btnClassicView.onclick = () => {
        const toggle = document.getElementById('hebat-floating-toggle');
        if (toggle) toggle.click();
      };
    }
    if (btnClassicEmpty) {
      btnClassicEmpty.onclick = () => {
        const toggle = document.getElementById('hebat-floating-toggle');
        if (toggle) toggle.click();
      };
    }

    // Course Index Toggle Handlers
    const toggleIndex = (forceState) => {
      const newState = typeof forceState === 'boolean' ? forceState : !state.isCourseIndexOpen;
      state.isCourseIndexOpen = newState;
      try {
        localStorage.setItem('hebat_course_index_open', newState ? 'true' : 'false');
      } catch (e) {}

      const workspace = document.getElementById('hebat-course-workspace');
      if (workspace) {
        workspace.classList.toggle('index-open', newState);
        workspace.classList.toggle('index-collapsed', !newState);
      }
      const floatingToggle = document.getElementById('hebat-floating-course-index-toggle');
      if (floatingToggle) {
        floatingToggle.classList.toggle('hidden', newState);
      }
      const headerBtn = document.getElementById('btn-toggle-course-index');
      if (headerBtn) {
        headerBtn.classList.toggle('solid', newState);
        headerBtn.classList.toggle('ghost', !newState);
      }
    };

    const btnToggleIndex = document.getElementById('btn-toggle-course-index');
    if (btnToggleIndex) btnToggleIndex.onclick = () => toggleIndex();

    const btnCloseIndex = document.getElementById('btn-close-course-index');
    if (btnCloseIndex) btnCloseIndex.onclick = () => toggleIndex(false);

    const btnFloatingIndex = document.getElementById('hebat-floating-course-index-toggle');
    if (btnFloatingIndex) btnFloatingIndex.onclick = () => toggleIndex(true);

    // Smooth scroll for Course Index section links
    const indexNav = document.querySelector('.hebat-index-nav');
    if (indexNav) {
      indexNav.addEventListener('click', (e) => {
        const link = e.target.closest('.hebat-index-section-link');
        if (!link) return;
        const targetId = link.getAttribute('href');
        if (targetId && targetId.startsWith('#')) {
          e.preventDefault();
          const targetEl = document.querySelector(targetId);
          if (targetEl) {
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            document.querySelectorAll('.hebat-index-section-group').forEach(g => g.classList.remove('active'));
            const group = link.closest('.hebat-index-section-group');
            if (group) group.classList.add('active');
          }
        }
      });
    }

    // Assign view button: Submit trigger
    const btnSubmit = document.getElementById('btn-trigger-moodle-submit');
    if (btnSubmit) {
      btnSubmit.onclick = () => {
        // Coba cari tombol submit asli Moodle
        const nativeBtn = document.querySelector('.singlebutton form button, .singlebutton form input[type="submit"], a.btn-primary[href*="action=editsubmission"]');
        if (nativeBtn) {
          nativeBtn.click();
        } else {
          // Beralih ke tampilan klasik Moodle agar form terlihat
          const toggle = document.getElementById('hebat-floating-toggle');
          if (toggle) toggle.click();
          window.scrollTo({ top: 300, behavior: 'smooth' });
        }
      };
    }

    // Notification Popover Dropdown Toggle
    const notifToggleBtn = document.getElementById('hebat-notif-toggle-btn');
    const notifDropdown = document.getElementById('hebat-notif-dropdown');
    const notifCloseBtn = document.getElementById('hebat-notif-close');
    const notifMarkReadBtn = document.getElementById('hebat-notif-mark-read');

    if (notifToggleBtn && notifDropdown) {
      notifToggleBtn.onclick = (e) => {
        e.stopPropagation();
        const isOpen = notifDropdown.classList.contains('show');
        notifDropdown.classList.toggle('show', !isOpen);
        notifToggleBtn.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');

        if (!isOpen) {
          // Trigger native Moodle notification toggle in background jika tersedia untuk trigger AJAX fetch
          // Menggunakan bubbles: false agar tidak memicu click listener luar yang menutup dropdown sendiri
          const nativeToggle = document.querySelector('[data-region="popover-region-notifications"] [data-region="popover-region-toggle"], .popover-region-notifications .popover-region-toggle');
          if (nativeToggle && !nativeToggle.closest('.hebat-notif-wrapper')) {
            try { 
              nativeToggle.dispatchEvent(new MouseEvent('click', { bubbles: false, cancelable: true })); 
            } catch(err) {}
          }
          // Tutup menu user jika sedang terbuka
          if (userDropdownMenu) {
            userDropdownMenu.classList.remove('show');
            if (userBadgeBtn) {
              userBadgeBtn.setAttribute('aria-expanded', 'false');
              userBadgeBtn.classList.remove('menu-open');
            }
          }
        }
      };

      if (notifCloseBtn) {
        notifCloseBtn.onclick = (e) => {
          e.stopPropagation();
          notifDropdown.classList.remove('show');
          notifToggleBtn.setAttribute('aria-expanded', 'false');
        };
      }

      if (notifMarkReadBtn) {
        notifMarkReadBtn.onclick = (e) => {
          e.stopPropagation();
          // Trigger native Moodle mark-all-read jika ada (bubbles: false)
          const nativeMark = document.querySelector('[data-region="popover-region-notifications"] [data-action="mark-all-read"], .popover-region-notifications [data-action="mark-all-notifications-as-read"]');
          if (nativeMark) {
            try { 
              nativeMark.dispatchEvent(new MouseEvent('click', { bubbles: false, cancelable: true })); 
            } catch(err) {}
          }
          // Perbarui state internal & UI langsung
          if (state.userData) state.userData.unreadNotifications = 0;
          (state.notifications || []).forEach(n => { n.isUnread = false; });
          const badge = notifToggleBtn.querySelector('.hebat-notif-badge');
          if (badge) badge.remove();
          const notifBody = notifDropdown.querySelector('.hebat-notif-body');
          if (notifBody) notifBody.innerHTML = renderNotificationItemsHTML();
        };
      }

      document.addEventListener('click', (e) => {
        if (notifToggleBtn.contains(e.target) || notifDropdown.contains(e.target) || e.target.closest('[data-region="popover-region-notifications"]')) {
          return;
        }
        notifDropdown.classList.remove('show');
        notifToggleBtn.setAttribute('aria-expanded', 'false');
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          notifDropdown.classList.remove('show');
          notifToggleBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    // User Menu Dropdown Toggle
    const userBadgeBtn = document.getElementById('hebat-user-badge-btn');
    const userDropdownMenu = document.getElementById('hebat-user-dropdown-menu');

    if (userBadgeBtn && userDropdownMenu) {
      userBadgeBtn.onclick = (e) => {
        e.stopPropagation();
        const isOpen = userDropdownMenu.classList.contains('show');
        userDropdownMenu.classList.toggle('show', !isOpen);
        userBadgeBtn.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');
        userBadgeBtn.classList.toggle('menu-open', !isOpen);

        if (!isOpen && notifDropdown) {
          notifDropdown.classList.remove('show');
          if (notifToggleBtn) notifToggleBtn.setAttribute('aria-expanded', 'false');
        }
      };

      document.addEventListener('click', (e) => {
        if (!userBadgeBtn.contains(e.target) && !userDropdownMenu.contains(e.target)) {
          userDropdownMenu.classList.remove('show');
          userBadgeBtn.setAttribute('aria-expanded', 'false');
          userBadgeBtn.classList.remove('menu-open');
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          userDropdownMenu.classList.remove('show');
          userBadgeBtn.setAttribute('aria-expanded', 'false');
          userBadgeBtn.classList.remove('menu-open');
        }
      });
    }

    // Course Card Action Handlers & Card Dropdown Toggle
    document.addEventListener('click', (e) => {
      // 0a. Calendar Prev Month
      const calPrev = e.target.closest('#btn-cal-prev');
      if (calPrev) {
        e.preventDefault();
        state.calendarMonth--;
        if (state.calendarMonth < 0) {
          state.calendarMonth = 11;
          state.calendarYear--;
        }
        updateCalendarWidgetUI();
        return;
      }

      // 0b. Calendar Next Month
      const calNext = e.target.closest('#btn-cal-next');
      if (calNext) {
        e.preventDefault();
        state.calendarMonth++;
        if (state.calendarMonth > 11) {
          state.calendarMonth = 0;
          state.calendarYear++;
        }
        updateCalendarWidgetUI();
        return;
      }

      // 0c. Calendar Today
      const calToday = e.target.closest('#btn-cal-today');
      if (calToday) {
        e.preventDefault();
        const now = new Date();
        state.calendarYear = now.getFullYear();
        state.calendarMonth = now.getMonth();
        state.calendarSelectedDay = now.getDate();
        updateCalendarWidgetUI();
        return;
      }

      // 0d. Calendar Day Click
      const calCell = e.target.closest('[data-cal-day]');
      if (calCell) {
        e.preventDefault();
        const day = parseInt(calCell.dataset.calDay, 10);
        const month = parseInt(calCell.dataset.calMonth, 10);
        const year = parseInt(calCell.dataset.calYear, 10);
        if (day) {
          state.calendarSelectedDay = day;
          if (month !== undefined && !isNaN(month)) state.calendarMonth = month;
          if (year !== undefined && !isNaN(year)) state.calendarYear = year;
          updateCalendarWidgetUI();
        }
        return;
      }

      // 0e. Deadlines Filter Tabs (Aktif / Semua / Selesai)
      const dlFilterBtn = e.target.closest('[data-dl-filter]');
      if (dlFilterBtn) {
        e.preventDefault();
        state.deadlineFilter = dlFilterBtn.dataset.dlFilter;
        saveCachedData();
        const container = document.querySelector('.hebat-deadlines-container');
        if (container) container.innerHTML = renderDeadlinesHTML();
        return;
      }

      // 0f. Toggle Done / Submit
      const doneBtn = e.target.closest('[data-action="toggle-done"]');
      if (doneBtn) {
        e.preventDefault();
        e.stopPropagation();
        const eventKey = doneBtn.dataset.eventKey;
        if (eventKey) toggleEventCompleted(eventKey);
        return;
      }

      // 0g. Toggle Skip (Group Leader Submission / False Alarm)
      const skipBtn = e.target.closest('[data-action="toggle-skip"]');
      if (skipBtn) {
        e.preventDefault();
        e.stopPropagation();
        const eventKey = skipBtn.dataset.eventKey;
        if (eventKey) toggleEventSkipped(eventKey);
        return;
      }

      // 1. Star / Unstar
      const starBtn = e.target.closest('[data-action="star"]');
      if (starBtn) {
        e.preventDefault();
        e.stopPropagation();
        const courseId = starBtn.dataset.courseId;
        if (courseId) toggleStarCourse(courseId);
        return;
      }

      // 2. Sembunyikan / Hide from view
      const hideBtn = e.target.closest('[data-action="hide"]');
      if (hideBtn) {
        e.preventDefault();
        e.stopPropagation();
        const courseId = hideBtn.dataset.courseId;
        if (courseId) toggleHideCourse(courseId);
        return;
      }

      // 3. Kembalikan / Restore to view
      const restoreBtn = e.target.closest('[data-action="restore"]');
      if (restoreBtn) {
        e.preventDefault();
        e.stopPropagation();
        const courseId = restoreBtn.dataset.courseId;
        if (courseId) toggleHideCourse(courseId);
        return;
      }

      // 4. Toggle Card 3-Dots Menu
      const menuBtn = e.target.closest('[data-action="toggle-menu"]');
      if (menuBtn) {
        e.preventDefault();
        e.stopPropagation();
        const wrap = menuBtn.closest('.hebat-card-menu-wrap');
        const dropdown = wrap?.querySelector('.hebat-card-dropdown');
        document.querySelectorAll('.hebat-card-dropdown.show').forEach(d => {
          if (d !== dropdown) d.classList.remove('show');
        });
        if (dropdown) dropdown.classList.toggle('show');
        return;
      }

      // 5. Close card dropdowns if clicked outside
      if (!e.target.closest('.hebat-card-menu-wrap')) {
        document.querySelectorAll('.hebat-card-dropdown.show').forEach(d => {
          d.classList.remove('show');
        });
      }

      // 6. Navigate when clicking anywhere on specimen card (except buttons & links)
      const card = e.target.closest('.hebat-specimen-card');
      if (card && !e.target.closest('button') && !e.target.closest('a') && !e.target.closest('.hebat-card-dropdown')) {
        const url = card.dataset.url;
        if (url && url !== '#') {
          window.location.href = url;
        }
        return;
      }

      // 7. Navigate when clicking on deadline card (except action buttons)
      const dlCard = e.target.closest('.hebat-deadline-card');
      if (dlCard && !e.target.closest('button') && !e.target.closest('a')) {
        const url = dlCard.dataset.url;
        if (url && url !== '#') {
          window.location.href = url;
        }
        return;
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.hebat-card-dropdown.show').forEach(d => {
          d.classList.remove('show');
        });
      }
    });
  }

  function attachFilterPillListeners() {
    const filterPillsContainer = document.getElementById('mycourses-filter-pills');
    if (!filterPillsContainer) return;
    filterPillsContainer.onclick = (e) => {
      const pill = e.target.closest('.hebat-pill');
      if (!pill) return;
      filterPillsContainer.querySelectorAll('.hebat-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      state.selectedCategory = pill.dataset.cat;
      const container = document.getElementById('mycourses-container');
      if (container) container.innerHTML = renderFilteredCoursesHTML();
    };
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-hebat-theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }

  function observeMoodleChanges() {
    let debounceTimer;
    const observer = new MutationObserver((mutations) => {
      const isOurAppMutation = mutations.some(m => m.target && (m.target.id === 'hebat-modern-app' || m.target.closest('#hebat-modern-app')));
      if (isOurAppMutation) return;

      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const hasNew = extractPageData();
        if (state.modernMode && hasNew) {
          updateDynamicDataUI();
        }
      }, 400);
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  function getGreeting() {
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 11) return 'Selamat Pagi';
    if (hour >= 11 && hour < 15) return 'Selamat Siang';
    if (hour >= 15 && hour < 18) return 'Selamat Sore';
    return 'Selamat Malam';
  }

  function getInitials(name) {
    if (!name) return 'UN';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
