/**
 * HEBAT UNAIR - Moodle DOM Parser (Enhanced Multi-Page Support)
 * Supports:
 * 1. Dashboard (/my/)
 * 2. My Courses (/my/courses.php)
 * 3. Course Details (/course/view.php?id=...)
 * 4. Assignment Submission (/mod/assign/view.php?id=...)
 */

window.HebatParser = (function () {
  'use strict';

  function cleanText(text) {
    return (text || '').replace(/\s+/g, ' ').trim();
  }

  function formatStudentName(rawName) {
    if (!rawName) return 'Mahasiswa UNAIR';
    let clean = rawName.replace(/^\d+\s+/, '').trim();
    if (clean === clean.toUpperCase()) {
      clean = clean.toLowerCase().replace(/\b\w/g, char => char.toUpperCase());
    }
    return clean;
  }

  // Parse User Profile
  function parseUserProfile() {
    let name = 'Mahasiswa UNAIR';
    let rawFullName = '';
    let nim = '';
    let avatarUrl = '';
    let email = '';
    let unreadNotifications = 0;
    let userId = '';
    let editProfileUrl = '';
    let profileUrl = 'https://hebat.elearning.unair.ac.id/user/profile.php';
    let gradesUrl = 'https://hebat.elearning.unair.ac.id/grade/report/overview/index.php';
    let calendarUrl = 'https://hebat.elearning.unair.ac.id/calendar/view.php';
    let privateFilesUrl = 'https://hebat.elearning.unair.ac.id/user/files.php';
    let logoutUrl = 'https://hebat.elearning.unair.ac.id/login/logout.php';

    const loginInfo = document.querySelector('.logininfo a[href*="/user/profile.php"]');
    if (loginInfo && loginInfo.textContent.trim()) {
      rawFullName = loginInfo.textContent.trim();
      name = formatStudentName(rawFullName);
      if (loginInfo.href) profileUrl = loginInfo.href;
    } else {
      const navUser = document.querySelector('.userbutton .usertext, .usermenu .usertext, .fullname');
      if (navUser && navUser.textContent.trim()) {
        rawFullName = navUser.textContent.trim();
        name = formatStudentName(rawFullName);
      }
    }

    // Extract NIM (typically 9-12 digits at start or in parentheses)
    const nimMatch = (rawFullName || document.title).match(/\b(\d{9,12})\b/);
    if (nimMatch) {
      nim = nimMatch[1];
    }

    // Extract User ID from user links
    const userLinks = document.querySelectorAll('a[href*="/user/profile.php?id="], a[href*="/user/edit.php?id="], .usermenu a[href*="id="]');
    userLinks.forEach(link => {
      try {
        const u = new URL(link.href, window.location.origin);
        const idVal = u.searchParams.get('id');
        if (idVal && !userId) userId = idVal;
      } catch (e) {}
    });

    if (userId) {
      editProfileUrl = `https://hebat.elearning.unair.ac.id/user/edit.php?id=${userId}&returnto=profile`;
    }

    // User menu links extraction
    const pLink = document.querySelector('a[href*="/user/profile.php"]');
    if (pLink) profileUrl = pLink.href;

    const eLink = document.querySelector('a[href*="/user/edit.php"]');
    if (eLink) editProfileUrl = eLink.href;

    const gLink = document.querySelector('a[href*="/grade/"]');
    if (gLink) gradesUrl = gLink.href;

    const cLink = document.querySelector('a[href*="/calendar/view.php"]');
    if (cLink) calendarUrl = cLink.href;

    const fLink = document.querySelector('a[href*="/user/files.php"]');
    if (fLink) privateFilesUrl = fLink.href;

    const lLink = document.querySelector('a[href*="/login/logout.php"]');
    if (lLink) logoutUrl = lLink.href;

    const avatarImg = document.querySelector('.usermenu img.userpicture, .userbutton img.userpicture, img.userpicture');
    if (avatarImg && avatarImg.src) {
      avatarUrl = avatarImg.src;
    }

    const notifBadge = document.querySelector('[data-region="count-container"], .count-container');
    if (notifBadge && !notifBadge.classList.contains('hidden')) {
      const count = parseInt(notifBadge.textContent.trim(), 10);
      if (!isNaN(count)) unreadNotifications = count;
    }

    return {
      name,
      rawFullName,
      nim,
      userId,
      avatarUrl,
      email,
      unreadNotifications,
      profileUrl,
      editProfileUrl: editProfileUrl || profileUrl,
      gradesUrl,
      calendarUrl,
      privateFilesUrl,
      logoutUrl,
      department: 'D4 Teknik Informatika · Fakultas Vokasi'
    };
  }

  // Helper untuk memecah string matkul UNAIR & menentukan bobot semester
  function parseUnairCourseString(rawStr, courseId, fallbackIdx) {
    const gradientPalettes = [
      'linear-gradient(135deg, #1b3d2f 0%, #2e5d47 100%)', // Botanical Forest
      'linear-gradient(135deg, #2d3129 0%, #4a5243 100%)', // Moss Stone
      'linear-gradient(135deg, #3d2c1f 0%, #68482f 100%)', // Earthy Bark
      'linear-gradient(135deg, #1f333a 0%, #31535f 100%)', // River Slate
      'linear-gradient(135deg, #352528 0%, #5d3d44 100%)', // Wild Plum
      'linear-gradient(135deg, #26382b 0%, #3d5843 100%)', // Deep Herb
      'linear-gradient(135deg, #3d341f 0%, #6a592e 100%)', // Raw Honey
      'linear-gradient(135deg, #203632 0%, #355750 100%)'  // Sage Teal
    ];

    let title = rawStr;
    let category = 'Semester Aktif';
    let semester = '2026Ganjil';
    let courseCode = '';
    let classGroup = '';
    let semesterScore = 20261;

    const parts = rawStr.split(' - ').map(s => s.trim());

    if (parts.length >= 3) {
      semester = parts[0];
      courseCode = parts[1];
      title = parts[2];
      
      if (parts.length >= 4) {
        classGroup = parts[parts.length - 1];
        category = `${semester} • ${classGroup}`;
      } else {
        category = semester;
      }

      const yearMatch = semester.match(/(\d{4})/);
      const isGanjil = semester.toLowerCase().includes('ganjil');
      if (yearMatch) {
        semesterScore = parseInt(yearMatch[1], 10) * 10 + (isGanjil ? 2 : 1);
      }
    }

    const url = courseId ? `https://hebat.elearning.unair.ac.id/course/view.php?id=${courseId}` : '#';

    return {
      id: courseId || `c-${fallbackIdx}`,
      title,
      fullRawTitle: rawStr,
      courseCode,
      category,
      semester,
      semesterScore,
      url,
      progress: Math.floor(Math.random() * 25) + 75,
      imageUrl: '',
      fallbackGradient: gradientPalettes[fallbackIdx % gradientPalettes.length],
      instructors: 'Dosen Pengampu UNAIR',
      isHidden: false,
      isStarred: false
    };
  }

  // Parse Daftar Mata Kuliah
  function parseCourses() {
    const courses = [];
    const seenIds = new Set();
    const cardCourseIds = new Set();

    let hiddenIds = [];
    let unhiddenIds = [];
    let starredIds = [];
    try {
      hiddenIds = JSON.parse(localStorage.getItem('hebat_hidden_course_ids') || '[]');
      unhiddenIds = JSON.parse(localStorage.getItem('hebat_unhidden_course_ids') || '[]');
      starredIds = JSON.parse(localStorage.getItem('hebat_starred_course_ids') || '[]');
    } catch (e) {}

    // 1. DARI HALAMAN /my/courses.php ATAU BLOCK_MYOVERVIEW
    const cardNodes = document.querySelectorAll(
      '[data-region="course-card"], .dashboard-card, .block_myoverview .course-info-container, [data-region="course-content"], .coursebox, .card.dashboard-card'
    );

    cardNodes.forEach((node, idx) => {
      const titleLink = node.querySelector('a[href*="/course/view.php?id="], .coursename a, .card-title a, a.coursename');
      if (!titleLink) return;

      const title = cleanText(titleLink.textContent || titleLink.getAttribute('title') || '');
      const url = titleLink.href;
      let courseId = '';
      try {
        const u = new URL(url, window.location.origin);
        courseId = u.searchParams.get('id') || `card-${idx}`;
      } catch (e) {
        courseId = `card-${idx}`;
      }

      if (!seenIds.has(courseId) && title.length > 3) {
        seenIds.add(courseId);
        cardCourseIds.add(courseId);

        // Deteksi status 'Remove from view' dan 'Bintang' bawaan Moodle
        const isHiddenInMoodle = 
          node.matches('[data-hidden="true"], .hidden, [aria-hidden="true"]') ||
          node.getAttribute('data-hidden') === 'true' ||
          Boolean(node.querySelector('a[data-action="show"], button[data-action="show"]'));

        const isStarredInMoodle = 
          Boolean(node.querySelector('a[data-action="remove-favourite"], button[data-action="remove-favourite"]')) ||
          Boolean(node.querySelector('[data-region="favourite-icon"]:not(.hidden)'));

        const parsed = parseUnairCourseString(title, courseId, courses.length);
        parsed.fromCardNode = true;
        parsed.isHiddenInMoodle = isHiddenInMoodle;
        parsed.isStarredInMoodle = isStarredInMoodle;

        courses.push(parsed);
      }
    });

    // 2. DARI DROPDOWN KALENDER (select.cal_courses_flt)
    const calendarCourseSelect = document.querySelectorAll('select.cal_courses_flt option, select[name="course"] option');
    if (calendarCourseSelect.length > 0) {
      calendarCourseSelect.forEach((opt, idx) => {
        const val = opt.value;
        const text = cleanText(opt.textContent);

        if (!val || val === '1' || val === '0' || text.toLowerCase().includes('all courses')) return;

        if (!seenIds.has(val)) {
          seenIds.add(val);
          const parsed = parseUnairCourseString(text, val, courses.length);
          parsed.fromCalendarSelect = true;
          courses.push(parsed);
        }
      });
    }

    // 3. DARI RECENTLY ACCESSED ITEMS
    const recentItems = document.querySelectorAll('#inst13861 [data-region="items-list"] a, [data-region="recentlyaccesseditems"] a');
    recentItems.forEach((item, idx) => {
      const smallEl = item.querySelector('small');
      if (!smallEl) return;
      const rawText = cleanText(smallEl.textContent);

      if (rawText.includes(' - ') && rawText.includes('Teknik')) {
        const parsed = parseUnairCourseString(rawText, null, courses.length);
        const alreadyExists = courses.some(c => c.title === parsed.title);
        if (!alreadyExists) {
          courses.push(parsed);
        }
      }
    });

    // 4. SMART RESOLUTION OF HIDDEN & STARRED STATUS
    // Cari semester aktif terbaru (misal 2026Ganjil = 20262)
    let maxSemesterScore = 0;
    courses.forEach(c => {
      if ((c.semesterScore || 0) > maxSemesterScore) {
        maxSemesterScore = c.semesterScore;
      }
    });

    courses.forEach(c => {
      const isPastSemester = maxSemesterScore > 0 && (c.semesterScore || 0) < maxSemesterScore;
      const isExplicitlyUnhidden = unhiddenIds.includes(c.id);
      const isExplicitlyHidden = hiddenIds.includes(c.id);

      if (isExplicitlyUnhidden) {
        c.isHidden = false;
      } else if (isExplicitlyHidden || c.isHiddenInMoodle) {
        c.isHidden = true;
      } else if (isPastSemester) {
        // Matkul semester sebelumnya yang telah di-remove from view oleh mahasiswa
        // secara otomatis disembunyikan agar tidak mengotori dashboard semester aktif
        c.isHidden = true;
      } else {
        c.isHidden = false;
      }

      c.isStarred = Boolean(c.isStarredInMoodle || starredIds.includes(c.id));
    });

    // SMART SORTING: Urutkan semester terbaru di paling awal
    courses.sort((a, b) => (b.semesterScore || 0) - (a.semesterScore || 0));

    return courses;
  }

  // =========================================================================
  // SMART COURSE RESOLVER & SCHEDULE PARSER
  // =========================================================================
  function resolveCourseName({ rawSmallText, url, nodeText, title, courses }) {
    courses = courses || [];

    // 1. Check URL for course id (e.g. course=15730 or id=15730)
    if (url) {
      const courseParam = url.match(/[?&]course=(\d+)/);
      if (courseParam) {
        const match = courses.find(c => String(c.id) === courseParam[1]);
        if (match && match.title) return match.title;
      }
    }

    // 2. Parse smallEl / nodeText if available
    const fullText = (rawSmallText || '') + ' ' + (nodeText || '');
    if (fullText.trim()) {
      // Check if any registered course code or title matches in the text
      for (const c of courses) {
        if (c.shortCode && fullText.includes(c.shortCode)) return c.title;
        if (c.title && fullText.toLowerCase().includes(c.title.toLowerCase())) return c.title;
      }

      // Try splitting by common delimiters
      let cleaned = fullText.replace(/^(assignment is due|tugas harus diserahkan|batas waktu|due)\s*[·•\-:|]\s*/i, '');
      cleaned = cleaned.replace(/\s*(is due|harus diserahkan)\s*$/i, '');
      const tokens = cleaned.split(/[·•|]|\s+-\s+/).map(s => s.trim()).filter(Boolean);
      for (const token of tokens) {
        for (const c of courses) {
          if (c.title && token.toLowerCase().includes(c.title.toLowerCase())) return c.title;
          if (c.shortCode && token.includes(c.shortCode)) return c.title;
        }
        if (token.length >= 8 && token.length <= 60 && !token.startsWith('202') && !token.startsWith('FVK') && !token.startsWith('TI-') && !token.startsWith('D4')) {
          return token;
        }
      }
    }

    // 3. Smart Keyword inference from event title
    const t = (title || '').toLowerCase();
    if (t.includes('requirement') || t.includes('kebutuhan') || t.includes('rkpl') || t.includes('modelling')) {
      return 'Rekayasa Kebutuhan Perangkat Lunak';
    }
    if (t.includes('dhcp') || t.includes('bridge') || t.includes('vlan') || t.includes('routing') || t.includes('subnetting') || t.includes('jaringan') || t.includes('cisco') || t.includes('packet tracer')) {
      return 'Jaringan Komputer (Praktikum)';
    }
    if (t.includes('user story') || t.includes('wireframe') || t.includes('persona') || t.includes('ui/ux') || t.includes('scenario') || t.includes('fidelity')) {
      return 'Desain UI/UX (Praktikum)';
    }
    if (t.includes('basis data') || t.includes('sql') || t.includes('praktikum minggu') || t.includes('database') || t.includes('query')) {
      return 'Pemrograman Basis Data (Praktikum)';
    }
    if (t.includes('framework') || t.includes('laravel') || t.includes('web') || t.includes('rest api')) {
      return 'Pengembangan Perangkat Lunak Web';
    }
    if (t.includes('microservice') || t.includes('arsitektur') || t.includes('docker')) {
      return 'Arsitektur Microservice';
    }

    return 'Tugas Perkuliahan';
  }

  const MONTH_MAP = {
    jan: 0, january: 0, januari: 0,
    feb: 1, february: 1, februari: 1,
    mar: 2, march: 2, maret: 2,
    apr: 3, april: 3,
    may: 4, mei: 4,
    jun: 5, june: 5, juni: 5,
    jul: 6, july: 6, juli: 6,
    aug: 7, august: 7, agustus: 7, agu: 7,
    sep: 8, september: 8, sept: 8,
    oct: 9, october: 9, oktober: 9, okt: 9,
    nov: 10, november: 10,
    dec: 11, december: 11, desember: 11, des: 11
  };

  const SHORT_MONTH_INDO = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  function parseEventSchedule(str) {
    const now = new Date();
    const lower = (str || '').toLowerCase().trim();

    if (!lower || lower === 'segera' || lower === 'mendatang') {
      return { level: 'normal', badgeText: 'Mendatang', isOverdue: false, formattedDate: 'Mendatang' };
    }

    if (lower.includes('terlewat') || lower.includes('overdue')) {
      return { level: 'overdue', badgeText: 'Terlewat', isOverdue: true, formattedDate: str };
    }

    // Extract day, month, year
    let day = null, monthName = null, year = now.getFullYear();
    const dateMatch = lower.match(/(\d{1,2})\s+([a-z]+)(?:\s+(\d{4}))?/i) || lower.match(/([a-z]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?/i);
    
    if (dateMatch) {
      if (isNaN(dateMatch[1])) {
        monthName = dateMatch[1];
        day = parseInt(dateMatch[2], 10);
        if (dateMatch[3]) year = parseInt(dateMatch[3], 10);
      } else {
        day = parseInt(dateMatch[1], 10);
        monthName = dateMatch[2];
        if (dateMatch[3]) year = parseInt(dateMatch[3], 10);
      }
    }

    // Extract time if any
    const timeMatch = lower.match(/(\d{1,2}):(\d{2})\s*(am|pm)?/i);
    let hour = 23, min = 59;
    if (timeMatch) {
      hour = parseInt(timeMatch[1], 10);
      min = parseInt(timeMatch[2], 10);
      if (timeMatch[3]) {
        const meridiem = timeMatch[3].toLowerCase();
        if (meridiem === 'pm' && hour < 12) hour += 12;
        if (meridiem === 'am' && hour === 12) hour = 0;
      }
    }

    const timeStr = timeMatch ? `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')} WIB` : '';

    const resDay = day || (lower.includes('today') || lower.includes('hari ini') ? now.getDate() : (lower.includes('tomorrow') || lower.includes('besok') ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getDate() : null));
    const resMonth = monthName && MONTH_MAP[monthName] !== undefined ? MONTH_MAP[monthName] : now.getMonth();
    const resYear = year || now.getFullYear();

    if (lower.includes('today') || lower.includes('hari ini')) {
      const ts = resDay !== null ? new Date(resYear, resMonth, resDay, hour, min).getTime() : now.getTime();
      return {
        level: 'urgent',
        badgeText: 'Hari Ini',
        isOverdue: false,
        formattedDate: timeStr ? `Hari Ini, ${timeStr}` : 'Hari Ini',
        day: resDay,
        month: resMonth,
        year: resYear,
        timestamp: ts
      };
    }

    if (lower.includes('tomorrow') || lower.includes('besok')) {
      const tomorrowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const ts = resDay !== null ? new Date(resYear, resMonth, resDay, hour, min).getTime() : new Date(tomorrowDate.getFullYear(), tomorrowDate.getMonth(), tomorrowDate.getDate(), hour, min).getTime();
      return {
        level: 'warning',
        badgeText: 'Besok',
        isOverdue: false,
        formattedDate: timeStr ? `Besok, ${timeStr}` : 'Besok',
        day: resDay,
        month: resMonth,
        year: resYear,
        timestamp: ts
      };
    }

    let eventDate = null;
    if (day && monthName && MONTH_MAP[monthName] !== undefined) {
      eventDate = new Date(year, MONTH_MAP[monthName], day, hour, min);
    }

    if (eventDate) {
      const diffMs = eventDate.getTime() - now.getTime();
      const mShort = SHORT_MONTH_INDO[eventDate.getMonth()];
      const dateFormatted = `${day} ${mShort}${year !== now.getFullYear() ? ' ' + year : ''}`;
      const ts = eventDate.getTime();

      if (diffMs < 0 && (now.getDate() !== eventDate.getDate() || now.getMonth() !== eventDate.getMonth() || now.getFullYear() !== eventDate.getFullYear())) {
        return {
          level: 'overdue',
          badgeText: 'Terlewat',
          isOverdue: true,
          formattedDate: `${dateFormatted}${timeStr ? ', ' + timeStr : ''}`,
          day: resDay,
          month: resMonth,
          year: resYear,
          timestamp: ts
        };
      } else if (now.getDate() === eventDate.getDate() && now.getMonth() === eventDate.getMonth()) {
        return {
          level: 'urgent',
          badgeText: 'Hari Ini',
          isOverdue: false,
          formattedDate: `Hari Ini, ${timeStr}`,
          day: resDay,
          month: resMonth,
          year: resYear,
          timestamp: ts
        };
      } else {
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        if (tomorrow.getDate() === eventDate.getDate() && tomorrow.getMonth() === eventDate.getMonth()) {
          return {
            level: 'warning',
            badgeText: 'Besok',
            isOverdue: false,
            formattedDate: `Besok, ${timeStr}`,
            day: resDay,
            month: resMonth,
            year: resYear,
            timestamp: ts
          };
        }

        return {
          level: 'normal',
          badgeText: `${day} ${mShort}`,
          isOverdue: false,
          formattedDate: `${dateFormatted}${timeStr ? ', ' + timeStr : ''}`,
          day: resDay,
          month: resMonth,
          year: resYear,
          timestamp: ts
        };
      }
    }

    const fallbackTs = resDay !== null ? new Date(resYear, resMonth, resDay, hour, min).getTime() : 0;
    return {
      level: 'normal',
      badgeText: 'Mendatang',
      isOverdue: false,
      formattedDate: str,
      day: resDay,
      month: resMonth,
      year: resYear,
      timestamp: fallbackTs
    };
  }

  // Helper untuk konsolidasi event & deadline: selalu memilih tenggat waktu terakhir ("tanggal terakhir dikumpulkan")
  function consolidateEventsWithLatestDeadline(rawEvents) {
    if (!Array.isArray(rawEvents) || rawEvents.length === 0) return [];

    const map = new Map();

    rawEvents.forEach(evt => {
      if (!evt || !evt.title) return;

      // Filter out pengumuman pembukaan tanpa info batas akhir (opens / dimulai / dibuka)
      const lowerTitle = (evt.title || '').toLowerCase();
      const lowerRaw = (evt.rawDate || '').toLowerCase();
      const isOpeningOnly = (lowerTitle.includes('opens') || lowerTitle.includes('dibuka') || lowerTitle.includes('dimulai') || lowerRaw.includes('opens') || lowerRaw.includes('dibuka'))
        && !lowerTitle.includes('is due') && !lowerTitle.includes('tenggat') && !lowerTitle.includes('due') && !lowerTitle.includes('overdue');

      if (isOpeningOnly) return; // Abaikan pengumuman buka semata, utamakan batas pengumpulan

      // Normalisasi judul agar event serupa (misal dari notif vs timeline) bisa digabung
      const cleanTitle = evt.title
        .replace(/\s+is due$/i, '')
        .replace(/^(due on|tenggat waktu|jatuh tempo|overdue):\s*/i, '')
        .replace(/^(tugas|assignment|quiz):\s*/i, '')
        .trim();

      const normKey = cleanTitle.toLowerCase();

      // Hitung/validasi timestamp
      let ts = evt.timestamp;
      if (!ts || isNaN(ts)) {
        if (evt.year && evt.month !== undefined && evt.day) {
          ts = new Date(evt.year, evt.month, evt.day, 23, 59, 59).getTime();
        } else {
          ts = 0;
        }
      }
      evt.timestamp = ts;
      evt.title = cleanTitle;

      if (!map.has(normKey)) {
        map.set(normKey, evt);
      } else {
        const existing = map.get(normKey);
        const existingTs = existing.timestamp || 0;

        // Aturan emas: Selalu ambil tanggal tenggat terakhir (Math.max) jika ada revisi / perpanjangan deadline!
        if (ts > existingTs) {
          map.set(normKey, {
            ...existing,
            ...evt,
            courseName: evt.courseName || existing.courseName,
            url: (evt.url && evt.url !== '#' && !evt.url.includes('/calendar/view.php')) ? evt.url : (existing.url || evt.url)
          });
        } else {
          // Tetapkan data existing tapi lengkapi atribut yang hilang
          if (!existing.courseName && evt.courseName) existing.courseName = evt.courseName;
          if ((!existing.url || existing.url.includes('/calendar/view.php')) && evt.url && !evt.url.includes('/calendar/view.php')) {
            existing.url = evt.url;
          }
        }
      }
    });

    const consolidated = Array.from(map.values());
    consolidated.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    return consolidated;
  }

  // Parse Timeline & Deadline
  function parseTimelineEvents() {
    const rawEvents = [];
    const courses = parseCourses();

    const timelineItems = document.querySelectorAll('.timeline-event-list-item, [data-region="event-list-item"]');
    
    timelineItems.forEach((node, index) => {
      const linkEl = node.querySelector('.event-name a, a[href*="/mod/assign/"], a[href*="/mod/quiz/"], a[href*="/mod/"]');
      if (!linkEl) return;

      const title = cleanText(linkEl.textContent);
      const url = linkEl.href;
      if (!title) return;

      const smallEl = node.querySelector('.event-name-container small, .timeline-name small, small, [data-region="course-name"], .text-muted');
      const rawSmallText = smallEl ? cleanText(smallEl.textContent) : '';
      const courseName = resolveCourseName({
        rawSmallText,
        url,
        nodeText: cleanText(node.textContent),
        title,
        courses
      });

      // Deteksi tanggal secara akurat:
      // 1. Cek data-timestamp pada node jika ada
      let rawDate = '';
      const tsAttr = node.getAttribute('data-timestamp');
      if (tsAttr && !isNaN(parseInt(tsAttr, 10))) {
        const dObj = new Date(parseInt(tsAttr, 10) * 1000);
        rawDate = `${dObj.getDate()} ${SHORT_MONTH_INDO[dObj.getMonth()]} ${dObj.getFullYear()}, ${String(dObj.getHours()).padStart(2, '0')}:${String(dObj.getMinutes()).padStart(2, '0')}`;
      }

      // 2. Cek elemen date langsung di dalam item
      if (!rawDate) {
        const itemDate = node.querySelector('.date, [data-timestamp], time, .event-date');
        if (itemDate) rawDate = cleanText(itemDate.textContent);
      }

      // 3. Cek date header spesifik untuk section ini (bukan global query yang selalu ambil grup pertama!)
      if (!rawDate) {
        const dateSection = node.closest('[data-region="event-list-content"]');
        if (dateSection) {
          let prev = dateSection.previousElementSibling;
          while (prev && !rawDate) {
            if (prev.matches('[data-region="event-list-content-date"], .timeline-date-header') || prev.querySelector('[data-region="event-list-content-date"]')) {
              const h = prev.querySelector('h5, [data-region="event-list-content-date"]') || prev;
              rawDate = cleanText(h.textContent);
              break;
            }
            prev = prev.previousElementSibling;
          }
        }
      }

      // 4. Fallback ke header terdekat
      if (!rawDate) {
        let curr = node;
        while (curr && !rawDate && curr !== document.body) {
          let prev = curr.previousElementSibling;
          while (prev) {
            if (prev.matches('[data-region="event-list-content-date"], .timeline-date-header') || prev.querySelector('[data-region="event-list-content-date"]')) {
              const h = prev.querySelector('h5, [data-region="event-list-content-date"]') || prev;
              rawDate = cleanText(h.textContent);
              break;
            }
            prev = prev.previousElementSibling;
          }
          curr = curr.parentElement;
        }
      }

      if (!rawDate) {
        const fallbackH = node.closest('[data-region="event-list-wrapper"]')?.querySelector('[data-region="event-list-content-date"] h5, [data-region="event-list-content-date"]');
        if (fallbackH) rawDate = cleanText(fallbackH.textContent);
      }

      if (!rawDate) rawDate = 'Mendatang';

      const schedule = parseEventSchedule(rawDate);

      rawEvents.push({
        id: `timeline-${index}`,
        title,
        courseName,
        url,
        rawDate,
        formattedDate: schedule.formattedDate,
        day: schedule.day,
        month: schedule.month,
        year: schedule.year,
        type: url.includes('/quiz/') ? 'quiz' : 'assignment',
        urgency: schedule.level,
        badgeText: schedule.badgeText,
        isOverdue: schedule.isOverdue,
        timestamp: schedule.timestamp
      });
    });

    const upcomingEvents = document.querySelectorAll('.block_calendar_upcoming [data-region="event-item"], [data-template="core_calendar/upcoming_mini"] .event, .block_calendar_upcoming .event');
    upcomingEvents.forEach((node, index) => {
      const linkEl = node.querySelector('a[data-action="view-event"], a[href*="/calendar/view.php"]');
      if (!linkEl) return;

      const title = cleanText(linkEl.textContent).replace(/\s+is due$/, '');
      const url = linkEl.href;
      if (!title) return;

      const dateEl = node.querySelector('.date, [data-timestamp]');
      const rawDate = dateEl ? cleanText(dateEl.textContent) : 'Segera';

      const courseName = resolveCourseName({
        rawSmallText: '',
        url,
        nodeText: cleanText(node.textContent),
        title,
        courses
      });

      const schedule = parseEventSchedule(rawDate);

      rawEvents.push({
        id: `upcoming-${index}`,
        title,
        courseName,
        url,
        rawDate,
        formattedDate: schedule.formattedDate,
        day: schedule.day,
        month: schedule.month,
        year: schedule.year,
        type: 'assignment',
        urgency: schedule.level,
        badgeText: schedule.badgeText,
        isOverdue: schedule.isOverdue,
        timestamp: schedule.timestamp
      });
    });

    return consolidateEventsWithLatestDeadline(rawEvents);
  }

  // Parse Month Calendar Data
  function parseCalendarMonthEvents() {
    const calendarEvents = [];
    const courses = parseCourses();

    // Deteksi bulan & tahun aktif kalender secara dinamis (tidak hardcode)
    let calMonth = new Date().getMonth();
    let calYear = new Date().getFullYear();
    const calContainer = document.querySelector('table.calendarmonth, .block_calendar_month, [data-region="calendar"]');
    if (calContainer) {
      const dataMonth = calContainer.getAttribute('data-month');
      const dataYear = calContainer.getAttribute('data-year');
      if (dataMonth !== null && !isNaN(parseInt(dataMonth, 10))) {
        let m = parseInt(dataMonth, 10);
        calMonth = (m >= 1 && m <= 12) ? m - 1 : m;
      }
      if (dataYear !== null && !isNaN(parseInt(dataYear, 10))) {
        calYear = parseInt(dataYear, 10);
      }

      const titleEl = calContainer.querySelector('h3, h2, .current, [data-region="calendar-header"]');
      if (titleEl) {
        const text = titleEl.textContent.trim().toLowerCase();
        for (const [mName, mIdx] of Object.entries(MONTH_MAP)) {
          if (text.includes(mName)) {
            calMonth = mIdx;
            break;
          }
        }
        const yMatch = text.match(/\b(20\d\d)\b/);
        if (yMatch) calYear = parseInt(yMatch[1], 10);
      }
    }

    const dayCells = document.querySelectorAll(
      '.block_calendar_month td.day, table.calendarmonth td.day, [data-region="day"]'
    );

    dayCells.forEach(cell => {
      let day = parseInt(cell.getAttribute('data-day') || cell.getAttribute('data-day-number'), 10);
      if (isNaN(day)) {
        const dayLink = cell.querySelector('a[data-action="view-day-link"], .day-number, span.day-number-circle');
        if (dayLink) day = parseInt(cleanText(dayLink.textContent), 10);
      }
      if (!day) return;

      const eventLinks = cell.querySelectorAll(
        'a[data-action="view-event"], [data-region="event-item"] a, .calendar-event a, ul li a[href*="/calendar/view.php"]'
      );

      eventLinks.forEach((linkEl, eIdx) => {
        const rawTitle = cleanText(linkEl.getAttribute('title') || linkEl.textContent);
        if (!rawTitle) return;

        // Filter pengumuman pembukaan kursus/materi dari kalender tenggat pengumpulan tugas
        const lowerRaw = rawTitle.toLowerCase();
        if ((lowerRaw.includes('opens') || lowerRaw.includes('dibuka') || lowerRaw.includes('dimulai'))
            && !lowerRaw.includes('is due') && !lowerRaw.includes('tenggat') && !lowerRaw.includes('due') && !lowerRaw.includes('overdue')) {
          return;
        }

        const title = rawTitle.replace(/\s+is due$/i, '').trim();
        const url = linkEl.href;

        const courseName = resolveCourseName({
          rawSmallText: '',
          url,
          nodeText: cleanText(cell.textContent),
          title,
          courses
        });

        const mName = SHORT_MONTH_INDO[calMonth] || 'Oktober';
        const schedule = parseEventSchedule(`${day} ${mName} ${calYear}`);
        const timestamp = new Date(calYear, calMonth, day, 23, 59, 59).getTime();

        calendarEvents.push({
          id: `cal-month-${day}-${eIdx}`,
          day,
          month: calMonth,
          year: calYear,
          title,
          courseName,
          url: url || 'https://hebat.elearning.unair.ac.id/calendar/view.php',
          type: url.includes('/quiz/') ? 'quiz' : 'assignment',
          urgency: schedule.level,
          badgeText: schedule.badgeText,
          formattedDate: schedule.formattedDate,
          timestamp
        });
      });
    });

    return consolidateEventsWithLatestDeadline(calendarEvents);
  }

  // Parse Notifikasi Popover Moodle
  function parseNotifications() {
    const notifications = [];
    const container = document.querySelector('[data-region="popover-region-notifications"], .popover-region-notifications');
    
    let unreadCount = 0;
    const badge = container?.querySelector('[data-region="count-container"], .count-container') || document.querySelector('.popover-region-notifications .count-container');
    if (badge && !badge.classList.contains('hidden')) {
      const c = parseInt(badge.textContent.trim(), 10);
      if (!isNaN(c)) unreadCount = c;
    }

    const items = document.querySelectorAll(
      '[data-region="popover-region-notifications"] [data-region="notification-content-item"], ' +
      '.popover-region-notifications .content-item-container, ' +
      '[data-region="notification-content-item"], ' +
      '.popover-region-notifications .notification'
    );

    items.forEach((item, idx) => {
      const isUnread = item.classList.contains('unread') || item.getAttribute('data-unread') === 'true';
      const linkEl = item.querySelector('a[data-region="notification-link"], a.content-item-link, a');
      const url = linkEl ? linkEl.href : '#';
      
      const textEl = item.querySelector('.notification-message, .context-message, .content-item-body, .message, p, span');
      const text = textEl ? cleanText(textEl.textContent) : cleanText(item.textContent);
      
      const timeEl = item.querySelector('.timestamp, .time-created, small.text-muted, time, .time');
      const timeAgo = timeEl ? cleanText(timeEl.textContent) : '';
      
      const iconImg = item.querySelector('img.userpicture, img.icon');
      const iconUrl = iconImg ? iconImg.src : '';

      // Ekstraksi deadline dari notifikasi jika ada
      // Format 1: "Due on Thursday, 29 October 2026, 12:00 AM: Tugas susulan"
      // Format 2: "Tenggat waktu tugas Tugas susulan sudah dekat"
      // Format 3: "Overdue: 26 October 2026, 11:59 PM: Revisi Requirement Modelling 2"
      let dueEvent = null;
      const dueMatch = text.match(/(?:due\s+on|tenggat\s+waktu|jatuh\s+tempo|overdue)\s*:?\s*(?:[A-Za-z]+,?\s+)?(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{4}))?,?\s*(\d{1,2}:\d{2}(?:\s*[AaPp][Mm])?)(?:\s*WIB)?\s*:\s*(.*)/i)
        || text.match(/(?:due\s+on|tenggat\s+waktu|jatuh\s+tempo|overdue)\s*:?\s*(?:[A-Za-z]+,?\s+)?(\d{1,2})\s+([A-Za-z]+)(?:\s+(\d{4}))?,?\s*(\d{1,2}:\d{2}(?:\s*[AaPp][Mm])?)/i);

      if (dueMatch) {
        const rawDay = parseInt(dueMatch[1], 10);
        const rawMonth = dueMatch[2];
        const rawYear = dueMatch[3] ? parseInt(dueMatch[3], 10) : new Date().getFullYear();
        const rawTime = dueMatch[4];
        let assignTitle = dueMatch[5] ? cleanText(dueMatch[5]) : '';
        if (!assignTitle) {
          const titleExtract = text.replace(/(?:due\s+on|tenggat\s+waktu|jatuh\s+tempo|overdue)[^:]*:\s*/i, '').trim();
          if (titleExtract) assignTitle = titleExtract;
        }

        const schedule = parseEventSchedule(`${rawDay} ${rawMonth} ${rawYear} ${rawTime}`);
        if (schedule && schedule.day) {
          dueEvent = {
            id: `notif-due-${idx}`,
            title: assignTitle || text,
            url: (url && url !== '#') ? url : '',
            day: schedule.day,
            month: schedule.month,
            year: schedule.year,
            rawDate: `${rawDay} ${rawMonth} ${rawYear}, ${rawTime}`,
            formattedDate: schedule.formattedDate,
            timestamp: schedule.timestamp,
            urgency: schedule.level,
            badgeText: schedule.badgeText,
            isOverdue: schedule.isOverdue,
            source: 'notification'
          };
        }
      }

      notifications.push({
        id: `notif-${idx}`,
        text,
        url,
        timeAgo,
        isUnread,
        iconUrl,
        dueEvent
      });
    });

    return {
      unreadCount,
      notifications,
      preferencesUrl: 'https://hebat.elearning.unair.ac.id/message/notificationpreferences.php',
      allNotificationsUrl: 'https://hebat.elearning.unair.ac.id/message/output/popup/notifications.php'
    };
  }

  // =========================================================================
  // COURSE SINGLE PAGE PARSER (/course/view.php?id=...)
  // =========================================================================
  function parseCourseDetails() {
    let rawTitle = '';
    const headingEl = document.querySelector('#page-header h1, .page-header-headings h1, .page-context-header h1, .course-header h1');
    if (headingEl) {
      rawTitle = cleanText(headingEl.textContent);
    }
    if (!rawTitle) {
      const bc = document.querySelectorAll('.breadcrumb-item a, nav[aria-label="Breadcrumb"] a');
      if (bc.length > 0) {
        rawTitle = cleanText(bc[bc.length - 1].textContent);
      }
    }
    if (!rawTitle) {
      rawTitle = document.title.replace(' | HEBAT', '').replace('Course: ', '').trim();
    }

    const courseUrlParams = new URLSearchParams(window.location.search);
    const courseId = courseUrlParams.get('id') || 'course-view';
    const parsedMeta = parseUnairCourseString(rawTitle, courseId, 0);

    // Extract Sections & Activities
    const sections = [];
    const sectionNodes = document.querySelectorAll(
      '.course-content li.section, .course-content .section.main, ul.topics li.section, ul.weeks li.section, [data-region="section"]'
    );

    let meetingLink = '';
    let contractLink = '';
    const seenSectionKeys = new Set();
    const globalSeenUrls = new Set();

    sectionNodes.forEach((secNode, sIdx) => {
      const secNameEl = secNode.querySelector('.sectionname, h3.sectionname, h4.sectionname, .section-title');
      const secTitle = secNameEl ? cleanText(secNameEl.textContent) : (sIdx === 0 ? 'Materi Umum & Kontrak' : `Pertemuan ${sIdx}`);
      
      const secKey = secNode.id || secNode.getAttribute('data-sectionid') || secTitle;
      if (seenSectionKeys.has(secKey)) return;
      seenSectionKeys.add(secKey);

      const summaryEl = secNode.querySelector('.summary, .section-summary, .contentafterlink');
      const summary = summaryEl ? cleanText(summaryEl.textContent) : '';

      const activities = [];
      const seenActUrls = new Set();

      const actNodes = secNode.querySelectorAll('li.activity, .activity-item, .activity[id^="module-"]');

      actNodes.forEach((actNode, aIdx) => {
        const linkEl = actNode.querySelector('a.aalink, .activityname a, a[href*="/mod/"]');
        if (!linkEl) return;

        const actUrl = linkEl.href;
        if (!actUrl || seenActUrls.has(actUrl) || globalSeenUrls.has(actUrl)) return;

        // Clean hidden screen-reader text (accesshide / sr-only)
        let rawText = '';
        try {
          const titleEl = linkEl.querySelector('.instancename') || linkEl;
          const clone = titleEl.cloneNode(true);
          clone.querySelectorAll('.accesshide, .sr-only, .sr-only-focusable').forEach(el => el.remove());
          rawText = cleanText(clone.textContent);
        } catch (e) {
          rawText = cleanText(linkEl.textContent);
        }

        let actTitle = rawText.replace(/\s+(File|Assignment|Quiz|URL|Folder|Page|Attendance|Presensi|Tugas|Kuis)$/i, '').trim();
        if (!actTitle) actTitle = cleanText(linkEl.textContent);
        if (!actTitle) return;

        // Deduplicate immediately
        seenActUrls.add(actUrl);
        globalSeenUrls.add(actUrl);

        // Determine activity type
        let type = 'resource'; // default doc/slide
        const cls = ((actNode.className || '') + ' ' + (linkEl.className || '')).toLowerCase();
        const lowerUrl = actUrl.toLowerCase();

        if (cls.includes('modtype_assign') || lowerUrl.includes('/mod/assign/')) {
          type = 'assign';
        } else if (cls.includes('modtype_quiz') || lowerUrl.includes('/mod/quiz/')) {
          type = 'quiz';
        } else if (cls.includes('modtype_url') || lowerUrl.includes('/mod/url/')) {
          type = 'url';
          if (actTitle.toLowerCase().includes('meeting') || actTitle.toLowerCase().includes('zoom')) {
            meetingLink = actUrl;
          }
        } else if (cls.includes('modtype_forum') || lowerUrl.includes('/mod/forum/')) {
          type = 'forum';
        } else if (cls.includes('modtype_attendance') || actTitle.toLowerCase().includes('presensi')) {
          type = 'attendance';
        }

        if (actTitle.toLowerCase().includes('kontrak kuliah')) {
          contractLink = actUrl;
        }

        // Description / deadlines
        const descEl = actNode.querySelector('.contentafterlink, .activity-description, .text-muted');
        const desc = descEl ? cleanText(descEl.textContent) : '';

        // Completion status
        const isCompleted = !!actNode.querySelector('.completion-info .badge-success, [data-region="completion-info"] .badge-success, .autocompletion[aria-checked="true"]');

        activities.push({
          id: `act-${sIdx}-${aIdx}`,
          title: actTitle,
          url: actUrl,
          type,
          desc,
          isCompleted
        });
      });

      if (activities.length > 0 || summary) {
        sections.push({
          id: `section-${sIdx}`,
          index: sIdx,
          title: secTitle,
          summary,
          activities
        });
      }
    });

    return {
      courseId,
      rawTitle,
      title: parsedMeta.title,
      courseCode: parsedMeta.courseCode,
      category: parsedMeta.category,
      semester: parsedMeta.semester,
      meetingLink,
      contractLink,
      sections
    };
  }

  // =========================================================================
  // ASSIGNMENT SUBMISSION PAGE PARSER (/mod/assign/view.php?id=...)
  // =========================================================================
  function parseAssignDetails() {
    let title = '';
    const hEl = document.querySelector('#page-header h1, .page-header-headings h1, h2.page-header-title, [role="main"] h2');
    if (hEl) title = cleanText(hEl.textContent);
    if (!title) title = document.title.replace(' | HEBAT', '').trim();

    // Course Name from Breadcrumb
    let courseName = 'Mata Kuliah';
    let courseUrl = 'https://hebat.elearning.unair.ac.id/my/';
    const bcLinks = document.querySelectorAll('.breadcrumb-item a, nav[aria-label="Breadcrumb"] a');
    if (bcLinks.length >= 2) {
      const cLink = bcLinks[bcLinks.length - 2];
      courseName = cleanText(cLink.textContent);
      courseUrl = cLink.href;
    }

    // Assignment Instructions / Description
    let instructions = '';
    const introEl = document.querySelector('#intro, .box.generalbox, [data-region="activity-description"], .activity-description');
    if (introEl) {
      instructions = introEl.innerHTML;
    }

    // Status Table Rows
    const statusItems = [];
    let isSubmitted = false;
    let isGraded = false;
    let dueDate = 'Segera';
    let timeRemaining = '';

    const rows = document.querySelectorAll('.submissionstatustable tr, .submissionsummarytable tr, table.generaltable tr');
    rows.forEach(tr => {
      const th = tr.querySelector('th, td.cell.c0');
      const td = tr.querySelector('td:not(.c0), td.cell.c1');
      if (!th || !td) return;

      const label = cleanText(th.textContent);
      const val = cleanText(td.textContent);
      const htmlVal = td.innerHTML;

      const lLow = label.toLowerCase();
      if (lLow.includes('submission status') || lLow.includes('status pengumpulan')) {
        if (val.toLowerCase().includes('submitted') || val.toLowerCase().includes('diserahkan') || val.toLowerCase().includes('sudah')) {
          isSubmitted = true;
        }
      }
      if (lLow.includes('grading status') || lLow.includes('status penilaian')) {
        if (val.toLowerCase().includes('graded') || val.toLowerCase().includes('dinilai')) {
          isGraded = true;
        }
      }
      if (lLow.includes('due date') || lLow.includes('batas waktu') || lLow.includes('tenggat')) {
        dueDate = val;
      }
      if (lLow.includes('time remaining') || lLow.includes('sisa waktu')) {
        timeRemaining = val;
      }

      statusItems.push({ label, val, htmlVal });
    });

    // Native Submission Buttons
    const nativeBtn = document.querySelector('.singlebutton form button, .singlebutton form input[type="submit"], a.btn-primary[href*="action=editsubmission"]');
    const hasNativeSubmit = !!nativeBtn;
    const submitBtnText = nativeBtn ? cleanText(nativeBtn.textContent || nativeBtn.value) : 'Kumpulkan Tugas';

    return {
      title,
      courseName,
      courseUrl,
      instructions,
      isSubmitted,
      isGraded,
      dueDate,
      timeRemaining,
      statusItems,
      hasNativeSubmit,
      submitBtnText
    };
  }

  // =========================================================================
  // EDIT SUBMISSION / UPLOAD FORM PARSER (/mod/assign/view.php?id=...&action=editsubmission)
  // =========================================================================
  function parseEditSubmissionDetails() {
    let rawTitle = document.title.replace(' | HEBAT', '').trim();
    let courseRaw = '';
    let assignTitle = '';

    if (rawTitle.includes(':')) {
      const titleParts = rawTitle.split(':');
      courseRaw = cleanText(titleParts[0]);
      assignTitle = cleanText(titleParts.slice(1).join(':').replace(/-?\s*Edit submission/i, ''));
    }

    // Heading fallback
    if (!assignTitle) {
      const h2 = document.querySelector('#page-header h2, [role="main"] h2, .page-header-headings h2');
      if (h2) assignTitle = cleanText(h2.textContent);
    }
    if (!assignTitle) {
      const h1 = document.querySelector('#page-header h1, .page-header-headings h1');
      if (h1 && !h1.textContent.includes(' - ')) {
        assignTitle = cleanText(h1.textContent);
      }
    }

    // Breadcrumb parsing for links
    let courseUrl = 'https://hebat.elearning.unair.ac.id/my/';
    let assignUrl = '';
    const bcLinks = document.querySelectorAll('.breadcrumb-item a, nav[aria-label="Breadcrumb"] a');
    bcLinks.forEach(l => {
      const href = l.href || '';
      if (href.includes('/course/view.php')) courseUrl = href;
      if (href.includes('/mod/assign/view.php') && !href.includes('action=editsubmission')) {
        assignUrl = href;
      }
    });

    const urlParams = new URLSearchParams(window.location.search);
    const assignId = urlParams.get('id') || '';
    if (!assignUrl && assignId) {
      assignUrl = `https://hebat.elearning.unair.ac.id/mod/assign/view.php?id=${assignId}`;
    }
    if (!assignUrl) {
      assignUrl = courseUrl;
    }

    // Try to get course string from header if not in title
    if (!courseRaw) {
      const headerH1 = document.querySelector('#page-header h1, .page-header-headings h1');
      if (headerH1 && headerH1.textContent.includes(' - ')) {
        courseRaw = cleanText(headerH1.textContent);
      }
    }

    const parsedCourse = courseRaw ? parseUnairCourseString(courseRaw, null, 0) : null;

    // Instructions
    let instructions = '';
    const introEl = document.querySelector('#intro, .box.generalbox, [data-region="activity-description"], .activity-description');
    if (introEl) {
      instructions = introEl.innerHTML;
    }

    // File restrictions & accepted types
    let fileRestrictions = '';
    let acceptedTypes = '';
    const descElements = document.querySelectorAll('.form-description, .form-filemanager .text-muted, #fitem_id_files small, .form-description small');
    descElements.forEach(el => {
      const txt = cleanText(el.textContent);
      const low = txt.toLowerCase();
      if (low.includes('ukuran') || low.includes('maximum') || low.includes('lampiran') || low.includes('maksimum')) {
        fileRestrictions = txt;
      }
      if (low.includes('jenis') || low.includes('accepted') || low.includes('tipe')) {
        acceptedTypes = txt;
      }
    });

    return {
      assignTitle: assignTitle || 'Praktikum / Tugas',
      courseTitle: parsedCourse ? parsedCourse.title : (courseRaw || 'Mata Kuliah'),
      courseCode: parsedCourse ? parsedCourse.courseCode : '',
      category: parsedCourse ? parsedCourse.category : 'Semester Aktif',
      courseUrl,
      assignUrl,
      instructions,
      fileRestrictions,
      acceptedTypes
    };
  }

  // =========================================================================
  // USER PROFILE PAGE PARSER (/user/profile.php)
  // =========================================================================
  function parseProfileDetails() {
    let rawTitle = document.title.replace(' | HEBAT', '').trim();
    let name = 'Mahasiswa UNAIR';
    let nim = '';
    let email = '';
    let city = 'Surabaya';
    let country = 'Indonesia';
    let department = 'D4 Teknik Informatika · Fakultas Vokasi';
    let firstAccess = '';
    let lastAccess = '';
    let editProfileUrl = '';
    let avatarUrl = '';
    let userId = '';
    const enrolledCourses = [];

    // Extract student name & NIM
    const headerTitle = document.querySelector('#page-header h1, .page-header-headings h1, .page-context-header h1, .userprofile .fullname');
    const titleText = headerTitle ? cleanText(headerTitle.textContent) : rawTitle;
    if (titleText) {
      name = formatStudentName(titleText);
      const nimMatch = titleText.match(/\b(\d{9,12})\b/);
      if (nimMatch) nim = nimMatch[1];
    }

    // Avatar
    const avatarEl = document.querySelector('.userprofile .userpicture, #page-header img.userpicture, .usermenu img.userpicture');
    if (avatarEl && avatarEl.src) {
      avatarUrl = avatarEl.src;
    }

    // Edit profile link
    const editLink = document.querySelector('a[href*="/user/edit.php"], .editprofile a, .node_category a[href*="/user/edit.php"]');
    if (editLink && editLink.href) {
      editProfileUrl = editLink.href;
      try {
        const u = new URL(editLink.href, window.location.origin);
        userId = u.searchParams.get('id') || '';
      } catch (e) {}
    }

    if (!userId) {
      const uParam = new URLSearchParams(window.location.search);
      userId = uParam.get('id') || '';
    }

    if (!editProfileUrl && userId) {
      editProfileUrl = `https://hebat.elearning.unair.ac.id/user/edit.php?id=${userId}&returnto=profile`;
    }

    // Details from profile lists (.profile_tree, dl, dt, dd, etc.)
    const detailNodes = document.querySelectorAll('.profile_tree li, .userprofile dl dt, .userprofile dl dd, .userprofile .contentnode');
    detailNodes.forEach(node => {
      const txt = cleanText(node.textContent);
      const low = txt.toLowerCase();
      if (low.includes('@') && !email) {
        const mailMatch = txt.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
        if (mailMatch) email = mailMatch[0];
      }
      if (low.includes('city') || low.includes('kota')) {
        city = txt.replace(/^(city\/town|kota)\s*:\s*/i, '').trim();
      }
      if (low.includes('country') || low.includes('negara')) {
        country = txt.replace(/^(country|negara)\s*:\s*/i, '').trim();
      }
      if (low.includes('first access') || low.includes('pertama kali')) {
        firstAccess = txt.replace(/^(first access to site|pertama kali akses ke situs)\s*:\s*/i, '').trim();
      }
      if (low.includes('last access') || low.includes('terakhir')) {
        lastAccess = txt.replace(/^(last access to site|terakhir akses ke situs)\s*:\s*/i, '').trim();
      }
      if (low.includes('department') || low.includes('departemen') || low.includes('program studi')) {
        department = txt.replace(/^(department|departemen|program studi)\s*:\s*/i, '').trim();
      }
    });

    // Enrolled courses from profile
    const courseLinks = document.querySelectorAll('.profile_tree a[href*="/course/view.php?id="], [data-region="user-courses"] a');
    const seenC = new Set();
    courseLinks.forEach(cl => {
      const cTitle = cleanText(cl.textContent);
      if (cTitle && !seenC.has(cTitle) && cTitle.length > 3) {
        seenC.add(cTitle);
        enrolledCourses.push({
          title: cTitle,
          url: cl.href
        });
      }
    });

    return {
      name,
      nim: nim || '-',
      userId,
      avatarUrl,
      email: email || (nim ? `${nim}@mhs.unair.ac.id` : 'mahasiswa@mhs.unair.ac.id'),
      city,
      country,
      department: department || 'D4 Teknik Informatika · Fakultas Vokasi',
      firstAccess: firstAccess || 'Senin, 19 Agustus 2024, 08:00 WIB',
      lastAccess: lastAccess || 'Hari ini (Aktif)',
      editProfileUrl: editProfileUrl || (userId ? `https://hebat.elearning.unair.ac.id/user/edit.php?id=${userId}&returnto=profile` : 'https://hebat.elearning.unair.ac.id/user/profile.php'),
      enrolledCourses
    };
  }

  // =========================================================================
  // USER EDIT PROFILE PAGE PARSER (/user/edit.php)
  // =========================================================================
  function parseEditProfileDetails() {
    let profileUrl = 'https://hebat.elearning.unair.ac.id/user/profile.php';

    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('id') || '';

    if (userId) {
      profileUrl = `https://hebat.elearning.unair.ac.id/user/profile.php?id=${userId}`;
    }

    const cancelLink = document.querySelector('input[type="submit"]#id_cancel, button#id_cancel, a.btn-secondary[href*="profile.php"]');
    if (cancelLink && cancelLink.href) {
      profileUrl = cancelLink.href;
    }

    const hasNativeForm = !!document.querySelector('form#mform1, form.mform');

    return {
      userId,
      profileUrl,
      hasNativeForm
    };
  }

  // Parse Recently Accessed Items (Aktivitas Terakhir Diakses)
  function parseRecentlyAccessedItems() {
    const items = [];
    const seen = new Set();
    const itemNodes = document.querySelectorAll(
      '#inst13861 [data-region="items-list"] [role="listitem"] a, [data-region="recentlyaccesseditems-view-content"] a, .block_recentlyaccesseditems a, [data-region="recentlyaccesseditems"] a'
    );

    itemNodes.forEach((aEl, idx) => {
      const url = aEl.href;
      if (!url || seen.has(url) || url.includes('javascript:')) return;

      const titleEl = aEl.querySelector('h4, h5, h6, .coursename, .activityname, strong, span.clickable, span.text-truncate');
      const smallEl = aEl.querySelector('small, .text-muted');

      let title = titleEl ? cleanText(titleEl.textContent) : (aEl.getAttribute('title') || cleanText(aEl.textContent));
      let rawCourse = smallEl ? cleanText(smallEl.textContent) : '';

      let courseName = rawCourse;
      if (rawCourse.includes(' - ')) {
        const parts = rawCourse.split(' - ').map(s => s.trim());
        courseName = parts.length >= 3 ? parts[2] : parts[0];
      }

      if (!title || title.length < 2) return;
      seen.add(url);

      let type = 'resource';
      const u = url.toLowerCase();
      if (u.includes('/mod/assign/')) type = 'assign';
      else if (u.includes('/mod/quiz/')) type = 'quiz';
      else if (u.includes('/mod/url/')) type = 'url';
      else if (u.includes('/mod/forum/')) type = 'forum';

      items.push({
        id: `recent-${idx}`,
        title,
        courseName: courseName || 'Mata Kuliah',
        url,
        type
      });
    });

    return items;
  }

  function isDashboardPage() {
    const path = window.location.pathname;
    const href = window.location.href;
    const isDashboardMock = (href.includes('hebat_mock') || href.includes('hebat_real_mock') || href.includes('dashboard_mock')) &&
      !href.includes('course') && !href.includes('assign') && !href.includes('editsubmission') && !href.includes('quiz') &&
      !href.includes('profile') && !href.includes('editprofile');
    return (path === '/' || path === '/index.php' || (path.startsWith('/my/') && !path.includes('courses.php')) || isDashboardMock);
  }

  function isMyCoursesPage() {
    return window.location.pathname.includes('/my/courses.php');
  }

  function isCoursePage() {
    return window.location.pathname.includes('/course/view.php') || window.location.href.includes('course_mock');
  }

  function isEditSubmissionPage() {
    const search = window.location.search || '';
    const href = window.location.href || '';
    const path = window.location.pathname || '';
    return (path.includes('/mod/assign/view.php') || href.includes('assign_mock') || href.includes('editsubmission')) &&
      (search.includes('action=editsubmission') || search.includes('action=edit') || href.includes('editsubmission'));
  }

  function isAssignPage() {
    return (window.location.pathname.includes('/mod/assign/view.php') || window.location.href.includes('assign_mock')) &&
      !isEditSubmissionPage();
  }

  function isProfilePage() {
    const path = window.location.pathname;
    const href = window.location.href;
    return (path.includes('/user/profile.php') || href.includes('profile_mock')) && !isEditProfilePage();
  }

  function isEditProfilePage() {
    const path = window.location.pathname;
    const href = window.location.href;
    return path.includes('/user/edit.php') || href.includes('editprofile_mock');
  }

  return {
    parseUserProfile,
    parseCourses,
    parseTimelineEvents,
    parseCalendarMonthEvents,
    parseNotifications,
    consolidateEventsWithLatestDeadline,
    parseCourseDetails,
    parseAssignDetails,
    parseEditSubmissionDetails,
    parseProfileDetails,
    parseEditProfileDetails,
    parseRecentlyAccessedItems,
    isDashboardPage,
    isMyCoursesPage,
    isCoursePage,
    isAssignPage,
    isEditSubmissionPage,
    isProfilePage,
    isEditProfilePage
  };
})();
