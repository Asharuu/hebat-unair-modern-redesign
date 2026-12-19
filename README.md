<div align="center">

# HEBAT UNAIR — Modern Redesign

### Chromium Manifest V3 extension that redesigns Universitas Airlangga's HEBAT E-Learning (Moodle) interface across 8 page contexts.

**Zero build step, vanilla JavaScript DOM parser + renderer, Garden Light & Night Garden themes, and non-destructive native Moodle form mounting.**

[![Manifest](https://img.shields.io/badge/Manifest-V3-4285F4?style=flat-square)](manifest.json)
[![Browser](https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge%20%7C%20Brave-0078D6?style=flat-square)](manifest.json)
[![Version](https://img.shields.io/badge/Version-1.0.0-22C55E?style=flat-square)](manifest.json)
[![Target](https://img.shields.io/badge/Portal-HEBAT%20UNAIR-0F3B7D?style=flat-square)](https://hebat.elearning.unair.ac.id)

**[English](#english) · [Bahasa Indonesia](#bahasa-indonesia)**

<code>chrome://extensions → Developer mode → Load unpacked</code>

</div>

---

<a id="english"></a>
## English

**[Features](#en-features) · [Tutorial](#en-tutorial) · [Supported Pages & Controls](#en-pages) · [Architecture](#en-architecture) · [FAQ](#en-faq)**

<a id="en-features"></a>
### Features

| Category | Technical Details |
| :--- | :--- |
| **8 Moodle Page Contexts** | Detects and renders dedicated views for Dashboard (`/my/`), My Courses (`/my/courses.php`), Course View (`/course/view.php`), Assignment Status (`/mod/assign/view.php`), Assignment Upload (`action=editsubmission`), Public Profile (`/user/profile.php`), Edit Profile (`/user/edit.php`), and General Moodle Overlay (`/mod/quiz/*`, `/mod/resource/*`, `/mod/forum/*`). |
| **Native Form Preservation** | Mounts Moodle's original `#mform1` forms directly on assignment submission upload and profile edit pages so filepicker uploads, CSRF `sesskey` tokens, and form submissions post unmodified to HEBAT UNAIR. |
| **Non-Destructive Quiz & Forum Overlay** | Applies the `hebat-garden-overlay` class on general pages (quizzes, resources, forums, gradebooks), injecting the masthead and Garden palette without hiding or breaking native Moodle controls. |
| **Dual Garden Themes** | Popup switch between **Garden Terang** (`light`, warm oat-cream palette) and **Night Garden** (`dark`, `#0e1511` dark green surface), synced via `chrome.storage.sync`. |
| **Task Radar & Toolbar Badge** | Parses timeline deadlines and upcoming calendar events, tracks done/skipped status, and updates the extension toolbar badge with pending task count via `background.js` (`UPDATE_PENDING_TASKS_COUNT`). |
| **Course Catalog Controls** | Instant course search, semester filter pills, Grid/List layout toggle, course star/hide preferences, and quick academic portal links (Cybercampus, AULA, Digital Library, Zoom). |
| **Account Dropdown Menu** | Masthead user menu linking to Profile, Edit Profile, Grades (`/grade/report/overview/index.php`), Calendar (`/calendar/view.php`), Private Files (`/user/files.php`), and Moodle's `sesskey`-validated Logout URL. |

<a id="en-tutorial"></a>
### Tutorial & Usage

#### 1. Installation (Load Unpacked)
1. Clone or download this repository:
   ```bash
   git clone https://github.com/Asharuu/hebat-unair-modern-redesign.git
   ```
2. Open your Chromium browser's extensions page:
   - Google Chrome: `chrome://extensions/`
   - Microsoft Edge: `edge://extensions/`
   - Brave: `brave://extensions/`
3. Enable **Developer mode** in the corner toggle.
4. Click **Load unpacked** and select the cloned `hebat-unair-modern-redesign` directory (the folder containing `manifest.json`).
5. Visit [hebat.elearning.unair.ac.id](https://hebat.elearning.unair.ac.id) and sign in normally.

#### 2. Switching Themes or Disabling the Redesign
1. Click the **HEBAT UNAIR** icon in your browser toolbar to open [popup/popup.html](popup/popup.html).
2. Toggle **Mode Tampilan Modern** on/off to switch between the Garden redesign and original Moodle.
3. Choose **Garden Terang** or **Night Garden** — the active tab reloads automatically with the saved preference.

#### 3. Offline Testing with Mock Sandboxes
Every page view can be previewed locally without logging into HEBAT UNAIR by opening the HTML fixtures in [mock/](mock/) directly in a browser (ensure *Allow access to file URLs* is enabled on the extension card if testing via content script injection, or open directly since each mock links `../content/content.css`, `../content/moodle-parser.js`, and `../content/content.js`):

| Fixture | Page Context |
| :--- | :--- |
| [mock/hebat_mock.html](mock/hebat_mock.html) | Dashboard & Course Catalog |
| [mock/hebat_real_mock.html](mock/hebat_real_mock.html) | Real HEBAT Moodle Dashboard DOM structure |
| [mock/hebat_user_screenshot_mock.html](mock/hebat_user_screenshot_mock.html) | Dashboard with notifications popover & timeline items |
| [mock/hebat_course_mock.html](mock/hebat_course_mock.html) | Single Course View (topics, Zoom link, assignments, quiz) |
| [mock/hebat_assign_mock.html](mock/hebat_assign_mock.html) | Assignment Submission Status view |
| [mock/hebat_editsubmission_mock.html](mock/hebat_editsubmission_mock.html) | Assignment File Upload (`#mform1` filemanager) |
| [mock/hebat_profile_mock.html](mock/hebat_profile_mock.html) | Student Public Profile |
| [mock/hebat_editprofile_mock.html](mock/hebat_editprofile_mock.html) | Edit Profile Form (`#mform1`) |
| [mock/hebat_quiz_mock.html](mock/hebat_quiz_mock.html) | Quiz attempt (`hebat-garden-overlay` non-destructive mode) |

#### 4. Regenerating Extension Icons *(Optional)*
If you want to generate programmatic `16x16`, `48x48`, and `128x128` PNG icons using Node's built-in `zlib` (zero external dependencies):
```bash
node generate_icons.js
```

<a id="en-pages"></a>
### Supported Pages & Controls

| Route / Pattern | Detected `pageType` | Behavior |
| :--- | :--- | :--- |
| `/`, `/index.php`, `/my/` | `dashboard` | Full Garden dashboard with greeting, active courses, deadline radar, recent items, and calendar widget. |
| `/my/courses.php` | `mycourses` | Searchable course catalog with semester filters and Grid/List toggle. |
| `/course/view.php?id=...` | `course` | Syllabus header card (quick Zoom & course contract access) plus grouped meeting sections. |
| `/mod/assign/view.php?id=...` | `assign` | Submission status banner, instructions, due-date table, and Moodle submit action button. |
| `/mod/assign/view.php?...&action=editsubmission` | `editsubmission` | Adopts native Moodle `#mform1` dropzone and file limits inside Garden layout. |
| `/user/profile.php` | `profile` | Editorial profile card, account metadata table, and enrolled courses list. |
| `/user/edit.php?id=...` | `editprofile` | Adopts native Moodle `#mform1` profile editor fields and avatar uploader. |
| `/mod/quiz/*`, `/mod/resource/*`, `/mod/forum/*`, others | `general` | Adds `hebat-garden-overlay` styling and top masthead while preserving all native Moodle DOM elements. |

<a id="en-architecture"></a>
### Architecture & Design

```text
hebat-unair-modern-redesign/
├── manifest.json             # MV3 config: storage & activeTab permissions, *.elearning.unair.ac.id match
├── background.js             # Service worker: initializes chrome.storage.sync defaults & pending task badge
├── generate_icons.js         # Zero-dependency Node.js PNG icon generator (16, 48, 128 px)
├── content/
│   ├── moodle-parser.js      # DOM scrapers for user profile, courses, timeline, notifications, assign, edit forms
│   ├── content.js            # Route detector, state manager, Garden UI renderer, dropdown & #mform1 mounter
│   └── content.css           # Garden Light / Night Garden CSS tokens, Young Serif + Hanken Grotesk + Geist Mono
├── popup/
│   ├── popup.html            # Extension popup UI
│   ├── popup.css             # Popup styles
│   └── popup.js              # Reads/writes chrome.storage.sync and triggers active tab reload
├── assets/
│   ├── unair_logo.png        # UNAIR seal asset
│   └── icons/                # icon16.png, icon48.png, icon128.png
└── mock/                     # 9 offline HTML sandboxes for local UI testing
```

- **Two-stage content script pipeline**: `content/moodle-parser.js` extracts structured data from Moodle's rendered DOM at `document_end`, exposing `window.HebatParser`, and `content/content.js` renders the corresponding view or overlay based on `detectCurrentPage()`.
- **Minimal permissions**: `manifest.json` requests only `storage` and `activeTab`, running solely on `*.elearning.unair.ac.id` (plus local `*mock*.html*` files for testing). No external backend or telemetry is used.

<a id="en-faq"></a>
### FAQ

- **Does this extension send my Moodle credentials or student data anywhere?**
  No. All parsing and rendering happen locally inside your browser tab. Only UI preferences (`modernMode`, `theme`, `viewMode`, etc.) are saved in `chrome.storage.sync`.
- **Will submitting assignments or taking quizzes break?**
  Assignment upload (`editsubmission`) and profile editing (`editprofile`) mount Moodle's live `#mform1` element without stripping hidden inputs or `sesskey`. Quiz and forum pages use `hebat-garden-overlay`, leaving native Moodle DOM elements intact. You can also turn off **Mode Tampilan Modern** from the popup at any time to restore classic Moodle immediately.
- **Which browsers are supported?**
  Any Chromium-based browser supporting Manifest V3 (Google Chrome, Microsoft Edge, Brave, Opera, Vivaldi).

---

<a id="bahasa-indonesia"></a>
## Bahasa Indonesia

**[Fitur Utama](#id-fitur) · [Tutorial](#id-tutorial) · [Halaman & Kontrol](#id-halaman) · [Arsitektur](#id-arsitektur) · [FAQ](#id-faq)**

<a id="id-fitur"></a>
### Fitur Utama

| Kategori | Detail Teknis |
| :--- | :--- |
| **8 Konteks Halaman Moodle** | Mendeteksi dan merender tampilan khusus untuk Beranda (`/my/`), Katalog Mata Kuliah (`/my/courses.php`), Ruang Kuliah (`/course/view.php`), Status Tugas (`/mod/assign/view.php`), Unggah Tugas (`action=editsubmission`), Profil Mahasiswa (`/user/profile.php`), Edit Profil (`/user/edit.php`), serta Overlay Halaman Umum (`/mod/quiz/*`, `/mod/resource/*`, `/mod/forum/*`). |
| **Adopsi Formulir Asli Moodle** | Memasang elemen `#mform1` asli Moodle secara langsung pada halaman unggah tugas dan edit profil, sehingga filepicker, token CSRF `sesskey`, dan pengiriman data tetap berjalan 100% langsung ke server HEBAT UNAIR. |
| **Mode Overlay Non-Destruktif untuk Kuis & Forum** | Menerapkan kelas `hebat-garden-overlay` pada halaman umum (kuis, modul PDF, forum, nilai) sehingga masthead dan tema Garden tampil tanpa menyembunyikan elemen asli Moodle. |
| **Dua Tema Garden** | Pilihan tema **Garden Terang** (`light`, latar oat-cream hangat) dan **Night Garden** (`dark`, permukaan `#0e1511`) melalui popup ekstensi yang tersinkronisasi lewat `chrome.storage.sync`. |
| **Radar Tenggat & Badge Toolbar** | Mem-parsing timeline tugas dan kalender mendatang, mendukung tanda selesai/lewati, dan menampilkan jumlah tugas tertunda pada badge ikon ekstensi lewat `background.js` (`UPDATE_PENDING_TASKS_COUNT`). |
| **Kontrol Katalog Mata Kuliah** | Pencarian instan, filter pill per semester, toggle tata letak Grid/List, opsi sembunyikan/bintang mata kuliah, serta tautan cepat portal UNAIR (Cybercampus, AULA, Perpustakaan Digital, Zoom). |
| **Dropdown Menu Akun** | Menu pengguna pada masthead menuju Profil, Edit Profil, Nilai (`/grade/report/overview/index.php`), Kalender (`/calendar/view.php`), Berkas Pribadi (`/user/files.php`), dan Logout resmi Moodle dengan `sesskey`. |

<a id="id-tutorial"></a>
### Tutorial & Cara Penggunaan

#### 1. Instalasi (Load Unpacked)
1. Clone atau unduh repositori ini:
   ```bash
   git clone https://github.com/Asharuu/hebat-unair-modern-redesign.git
   ```
2. Buka halaman ekstensi browser Chromium kamu:
   - Google Chrome: `chrome://extensions/`
   - Microsoft Edge: `edge://extensions/`
   - Brave: `brave://extensions/`
3. Aktifkan **Developer mode** (*Mode pengembang*).
4. Klik **Load unpacked** (*Muat yang belum dibongkar*) lalu pilih folder `hebat-unair-modern-redesign` (yang berisi `manifest.json`).
5. Buka [hebat.elearning.unair.ac.id](https://hebat.elearning.unair.ac.id) dan login seperti biasa.

#### 2. Mengganti Tema atau Menonaktifkan Redesign
1. Klik ikon **HEBAT UNAIR** di toolbar browser untuk membuka [popup/popup.html](popup/popup.html).
2. Aktifkan/nonaktifkan **Mode Tampilan Modern** untuk beralih antara tema Garden dan tampilan Moodle bawaan.
3. Pilih **Garden Terang** atau **Night Garden** — tab aktif akan dimuat ulang otomatis dengan preferensi baru.

#### 3. Pengujian Offline dengan Mock Sandbox
Seluruh tampilan halaman dapat diuji secara offline tanpa login ke HEBAT UNAIR dengan membuka berkas HTML di folder [mock/](mock/) langsung di browser (setiap berkas sudah menautkan `../content/content.css`, `../content/moodle-parser.js`, dan `../content/content.js`):

| Berkas Simulasi | Konteks Halaman |
| :--- | :--- |
| [mock/hebat_mock.html](mock/hebat_mock.html) | Beranda & Katalog Mata Kuliah |
| [mock/hebat_real_mock.html](mock/hebat_real_mock.html) | Simulasi struktur DOM riil Dashboard HEBAT UNAIR |
| [mock/hebat_user_screenshot_mock.html](mock/hebat_user_screenshot_mock.html) | Dashboard dengan popover notifikasi & daftar timeline |
| [mock/hebat_course_mock.html](mock/hebat_course_mock.html) | Ruang Kuliah Per Matkul (topik, tautan Zoom, tugas, kuis) |
| [mock/hebat_assign_mock.html](mock/hebat_assign_mock.html) | Status Penugasan |
| [mock/hebat_editsubmission_mock.html](mock/hebat_editsubmission_mock.html) | Meja Unggah Berkas Tugas (`#mform1` filemanager) |
| [mock/hebat_profile_mock.html](mock/hebat_profile_mock.html) | Profil Publik Mahasiswa |
| [mock/hebat_editprofile_mock.html](mock/hebat_editprofile_mock.html) | Formulir Edit Profil (`#mform1`) |
| [mock/hebat_quiz_mock.html](mock/hebat_quiz_mock.html) | Pengerjaan Kuis (mode overlay `hebat-garden-overlay`) |

#### 4. Membuat Ulang Ikon Ekstensi *(Opsional)*
Untuk menghasilkan ikon PNG `16x16`, `48x48`, dan `128x128` secara programatik menggunakan modul bawaan `zlib` Node.js (tanpa dependensi eksternal):
```bash
node generate_icons.js
```

<a id="id-halaman"></a>
### Halaman Didukung & Kontrol

| Rute / Pola URL | `pageType` Terdeteksi | Perilaku |
| :--- | :--- | :--- |
| `/`, `/index.php`, `/my/` | `dashboard` | Beranda Garden lengkap dengan sapaan mahasiswa, kartu mata kuliah aktif, radar tugas, akses terakhir, dan kalender. |
| `/my/courses.php` | `mycourses` | Katalog mata kuliah dengan pencarian, filter semester, dan tombol Grid/List. |
| `/course/view.php?id=...` | `course` | Kartu tajuk silabus (pintasan Zoom & kontrak kuliah) beserta daftar sesi pertemuan. |
| `/mod/assign/view.php?id=...` | `assign` | Banner status pengumpulan, petunjuk tugas, tabel tenggat, dan tombol submit Moodle. |
| `/mod/assign/view.php?...&action=editsubmission` | `editsubmission` | Mengadopsi dropzone `#mform1` dan batas berkas Moodle di dalam tata letak Garden. |
| `/user/profile.php` | `profile` | Kartu profil mahasiswa, tabel informasi akun, dan daftar mata kuliah terdaftar. |
| `/user/edit.php?id=...` | `editprofile` | Mengadopsi formulir `#mform1` edit profil dan unggah pasfoto Moodle asli. |
| `/mod/quiz/*`, `/mod/resource/*`, `/mod/forum/*`, lainnya | `general` | Mengaktifkan gaya `hebat-garden-overlay` dan masthead tanpa menyembunyikan elemen asli Moodle. |

<a id="id-arsitektur"></a>
### Arsitektur & Desain

```text
hebat-unair-modern-redesign/
├── manifest.json             # Konfigurasi MV3: izin storage & activeTab, target *.elearning.unair.ac.id
├── background.js             # Service worker: default chrome.storage.sync & badge jumlah tugas tertunda
├── generate_icons.js         # Generator ikon PNG Node.js tanpa dependensi eksternal (16, 48, 128 px)
├── content/
│   ├── moodle-parser.js      # Parser DOM profil, matkul, timeline, notifikasi, tugas, dan form edit
│   ├── content.js            # Detektor rute, manajemen state, renderer UI Garden, dropdown, & form mounter
│   └── content.css           # Token CSS Garden Light / Night Garden, tipografi Young Serif + Hanken Grotesk + Geist Mono
├── popup/
│   ├── popup.html            # Antarmuka popup ekstensi
│   ├── popup.css             # Styling popup
│   └── popup.js              # Membaca/menulis chrome.storage.sync dan memuat ulang tab aktif
├── assets/
│   ├── unair_logo.png        # Aset logo Universitas Airlangga
│   └── icons/                # icon16.png, icon48.png, icon128.png
└── mock/                     # 9 sandbox HTML offline untuk pengujian lokal
```

- **Pipeline content script dua tahap**: `content/moodle-parser.js` mengekstrak data terstruktur dari DOM Moodle pada `document_end` lewat `window.HebatParser`, lalu `content/content.js` merender tampilan atau overlay berdasarkan hasil `detectCurrentPage()`.
- **Izin minimal & lokal**: `manifest.json` hanya meminta izin `storage` dan `activeTab`, dan hanya berjalan di domain `*.elearning.unair.ac.id` (serta berkas `*mock*.html*` lokal untuk pengujian). Tidak ada server eksternal atau telemetri.

<a id="id-faq"></a>
### FAQ

- **Apakah ekstensi ini mengirim data akun atau kredensial Moodle ke server luar?**
  Tidak. Seluruh parsing dan rendering berjalan lokal di browser kamu. Hanya preferensi tampilan (`modernMode`, `theme`, `viewMode`, dll.) yang disimpan di `chrome.storage.sync`.
- **Apakah pengumpulan tugas atau pengerjaan kuis aman digunakan?**
  Halaman unggah tugas (`editsubmission`) dan edit profil (`editprofile`) langsung memasang elemen `#mform1` asli Moodle tanpa mengubah input tersembunyi atau `sesskey`. Halaman kuis dan forum memakai `hebat-garden-overlay` agar kontrol bawaan tetap utuh. Kamu juga dapat mematikan **Mode Tampilan Modern** kapan saja dari popup.
- **Browser apa saja yang didukung?**
  Semua browser berbasis Chromium yang mendukung Manifest V3 (Google Chrome, Microsoft Edge, Brave, Opera, Vivaldi).

---

<p align="center"><em>“Cleaner reading hierarchy for HEBAT UNAIR without breaking a single Moodle form.”</em></p>
