import type { MasteryStatus } from "@/lib/domain/mastery";

export type UiLocale = "en" | "id";

export const UI_LOCALE_COOKIE = "rl_lang";

export function parseUiLocale(value: string | undefined | null): UiLocale {
  return value === "id" ? "id" : "en";
}

export interface UiCopy {
  nav: {
    samples: string;
    howItWorks: string;
    library: string;
    tryFree: string;
  };
  hero: {
    headlineLine1: string;
    headlineLine2: string;
    subtitle: string;
    cta: string;
    notebookTag: string;
    notebookConcepts: string;
    notebookMastery: string;
    notebookFooter: string;
    verifiedLabel: string;
    confidenceLabel: string;
    sure: string;
    unsure: string;
    hintTag: string;
  };
  ingestion: {
    heading: string;
    subheading: string;
    tabSample: string;
    tabPaste: string;
    tabPdf: string;
    buildingTitle: string;
    steps: readonly [string, string, string];
    railDragHint: string;
    startDiagnostic: string;
    selectNotebook: string;
    startSampleQuiz: string;
    pasteTitleLabel: string;
    optional: string;
    pasteTitlePlaceholder: string;
    pasteNotesLabel: string;
    pasteNotesPlaceholder: string;
    pasteNeedMore: (remaining: number) => string;
    pasteReady: string;
    pasteSubmit: string;
    pdfTitlePlaceholder: string;
    pdfDropPrefix: string;
    pdfBrowse: string;
    pdfLimitHint: string;
    pdfReady: string;
    pdfChange: string;
    pdfSubmit: string;
    recentHeading: string;
    recentSavedHint: string;
    masteryLabel: string;
    conceptsUnit: string;
    roundUnit: (count: number) => string;
    misconceptionUnit: (count: number) => string;
    continueQuiz: string;
    openQuiz: string;
    masteryDashboard: string;
  };
  howItWorks: {
    kicker: string;
    heading: string;
    steps: readonly { num: string; title: string; body: string }[];
    footerNote: string;
    backToTop: string;
  };
  workspace: {
    home: string;
    quiz: string;
    mastery: string;
    notes: string;
    returnToQuiz: string;
  };
  quiz: {
    questionOf: (current: number, total: number) => string;
    diagnosticRound: (num: number) => string;
    retestRound: (num: number) => string;
    shortcutsHint: string;
    tried: string;
    confidenceLabel: string;
    sure: string;
    unsure: string;
    submitAnswer: string;
    noQuestions: string;
    goToDashboard: string;
    correct: string;
    correctAfterHints: (count: number) => string;
    answerRevealed: (letter: string) => string;
    nextQuestion: string;
    viewDashboard: string;
  };
  tutor: {
    misconceptionTitle: (letter: string) => string;
    wrongTitle: (letter: string) => string;
    guidedRecall: string;
    subtitle: string;
    stage1Label: string;
    stage2Label: string;
    getStage1: string;
    getStage2: string;
    revealAnswer: string;
  };
  citation: {
    heading: string;
    verified: string;
    paraphrased: string;
  };
  dashboard: {
    reportKicker: (concepts: number, rounds: number) => string;
    readinessLabel: string;
    acrossConcepts: (count: number) => string;
    statusLabels: Record<MasteryStatus, string>;
    allMasteredTitle: string;
    allMasteredBody: string;
    practiceAgain: string;
    retestWeak: (count: number) => string;
    generatingRetest: string;
    retestSubtitle: string;
    breakdownHeading: string;
    orderedByUrgency: string;
    attemptUnit: (count: number) => string;
    masteryLabel: string;
    highConfidenceMisconception: (count: number) => string;
    roundHistoryHeading: string;
    sessionUnit: (count: number) => string;
    completed: string;
    inProgress: string;
    roundStats: (resolved: number, total: number, correct: number) => string;
    reviewRound: string;
    continueRound: string;
    originalNotesHeading: string;
    verifiedExcerpts: (count: number) => string;
  };
}

export const UI_COPY: Record<UiLocale, UiCopy> = {
  en: {
    nav: {
      samples: "Samples",
      howItWorks: "How it works",
      library: "Library",
      tryFree: "Try Free",
    },
    hero: {
      headlineLine1: "Stop Re-Reading.",
      headlineLine2: "Prove What You Know.",
      subtitle:
        "Turn study notes or PDFs into source-cited diagnostic quizzes, catch high-confidence misconceptions, and reason through 2-stage streaming Socratic hints.",
      cta: "Start a Sample Quiz",
      notebookTag: "Subject Notebook",
      notebookConcepts: "4 concepts",
      notebookMastery: "84% mastery",
      notebookFooter: "Source-cited active recall",
      verifiedLabel: "Verified in notes",
      confidenceLabel: "Confidence:",
      sure: "Sure",
      unsure: "Unsure",
      hintTag: "Socratic Hint · Stage 1",
    },
    ingestion: {
      heading: "Start a Diagnostic Session",
      subheading:
        "Slide or click a sample notebook below, paste your own lecture notes, or drop in a text-based PDF.",
      tabSample: "Try a Sample",
      tabPaste: "Paste Notes",
      tabPdf: "Upload PDF",
      buildingTitle: "Building your diagnostic session",
      steps: [
        "Extracting & cleaning study material",
        "Identifying core testable concepts",
        "Generating source-cited diagnostic questions",
      ],
      railDragHint: "Drag, scroll, or click a notebook to browse",
      startDiagnostic: "Start diagnostic",
      selectNotebook: "Select notebook",
      startSampleQuiz: "Start Sample Quiz",
      pasteTitleLabel: "Study set title",
      optional: "(optional)",
      pasteTitlePlaceholder:
        "e.g. Termodinamika Bab 3 or Operating Systems Deadlocks",
      pasteNotesLabel: "Study notes (Indonesian or English)",
      pasteNotesPlaceholder:
        "Paste at least 500 characters of lecture notes, textbook summary, or exam review sheet...",
      pasteNeedMore: (remaining) =>
        `Add ${remaining.toLocaleString()} more characters to generate a grounded diagnostic quiz.`,
      pasteReady: "Ready — quiz language will automatically match your notes.",
      pasteSubmit: "Generate Diagnostic Quiz",
      pdfTitlePlaceholder: "e.g. Lecture 4 — Monetary Policy",
      pdfDropPrefix: "Drop a text-based PDF here, or",
      pdfBrowse: "browse files",
      pdfLimitHint:
        "Max 5 MB · Scanned/image-only PDFs are rejected clearly",
      pdfReady: "PDF ready",
      pdfChange: "Choose a different file",
      pdfSubmit: "Extract & Generate Quiz",
      recentHeading: "Your Recent Study Notebooks",
      recentSavedHint: "Saved to this browser session",
      masteryLabel: "Mastery",
      conceptsUnit: "concepts",
      roundUnit: (count) => `${count} ${count === 1 ? "round" : "rounds"}`,
      misconceptionUnit: (count) =>
        `${count} ${count === 1 ? "misconception" : "misconceptions"}`,
      continueQuiz: "Continue quiz",
      openQuiz: "Open quiz",
      masteryDashboard: "Mastery dashboard",
    },
    howItWorks: {
      kicker: "How RecallLoop Works",
      heading: "Built like a diagnostic feedback loop, not a chat wrapper.",
      steps: [
        {
          num: "01",
          title: "Source-Cited Questions",
          body: "Every diagnostic item is grounded in a verbatim excerpt verified directly against your study notes.",
        },
        {
          num: "02",
          title: "Confidence Self-Check",
          body: "Pair every answer with Sure or Unsure to expose dangerous high-confidence misconceptions immediately.",
        },
        {
          num: "03",
          title: "2-Stage Socratic Tutor",
          body: "Wrong answers trigger progressive streaming hints that guide your reasoning instead of dumping solutions.",
        },
        {
          num: "04",
          title: "Targeted Weak-Spot Retest",
          body: "Deterministic PostgreSQL mastery tracks every concept and generates fresh rounds strictly for weak areas.",
        },
      ],
      footerNote:
        "RecallLoop · Diagnostic Active-Recall & Socratic Mastery Engine",
      backToTop: "Back to top ↑",
    },
    workspace: {
      home: "Home",
      quiz: "Quiz",
      mastery: "Mastery",
      notes: "Notes",
      returnToQuiz: "Return to Quiz",
    },
    quiz: {
      questionOf: (current, total) => `Question ${current} of ${total}`,
      diagnosticRound: (num) => `Diagnostic Round ${num}`,
      retestRound: (num) => `Weak-Spot Retest #${num}`,
      shortcutsHint: "1–4 select · Enter submit",
      tried: "Tried",
      confidenceLabel: "Confidence:",
      sure: "Sure",
      unsure: "Unsure",
      submitAnswer: "Submit Answer",
      noQuestions: "No questions found in this round.",
      goToDashboard: "Go to mastery dashboard",
      correct: "Correct!",
      correctAfterHints: (count) =>
        `Correct after ${count} ${count === 1 ? "hint" : "hints"}`,
      answerRevealed: (letter) => `Answer revealed: Option ${letter}`,
      nextQuestion: "Next Question",
      viewDashboard: "View Mastery Dashboard",
    },
    tutor: {
      misconceptionTitle: (letter) =>
        `High-confidence misconception caught (Option ${letter})`,
      wrongTitle: (letter) => `Not quite right yet (Option ${letter})`,
      guidedRecall: "Guided Recall",
      subtitle:
        "Reason through the concept with a progressive Socratic hint, select another option to retry, or reveal the grounded citation.",
      stage1Label: "Socratic Hint · Stage 1",
      stage2Label: "Deeper Clue · Stage 2",
      getStage1: "Get Socratic Hint (Stage 1)",
      getStage2: "Get Deeper Hint (Stage 2)",
      revealAnswer: "Reveal Answer & Citation",
    },
    citation: {
      heading: "Source Excerpt",
      verified: "Verified in notes",
      paraphrased: "Paraphrased",
    },
    dashboard: {
      reportKicker: (concepts, rounds) =>
        `Concept Mastery Report · ${concepts} concepts · ${rounds} ${rounds === 1 ? "round" : "rounds"}`,
      readinessLabel: "Diagnostic Readiness",
      acrossConcepts: (count) => `across ${count} concepts`,
      statusLabels: {
        mastered: "Mastered",
        developing: "Developing",
        weak: "Weak",
        misconception: "Misconception",
        untested: "Untested",
      },
      allMasteredTitle: "All concepts mastered",
      allMasteredBody:
        "Every concept reached ≥80% mastery with clean recall.",
      practiceAgain: "Practice Round 1 Again",
      retestWeak: (count) => `Retest Weak Concepts (${count})`,
      generatingRetest: "Generating targeted round...",
      retestSubtitle: "Fresh stems targeting misconceptions & weak spots",
      breakdownHeading: "Concept Breakdown",
      orderedByUrgency: "Ordered by urgency",
      attemptUnit: (count) => `${count} ${count === 1 ? "attempt" : "attempts"}`,
      masteryLabel: "Mastery",
      highConfidenceMisconception: (count) =>
        `${count} high-confidence ${count === 1 ? "misconception" : "misconceptions"}`,
      roundHistoryHeading: "Round History",
      sessionUnit: (count) => `${count} ${count === 1 ? "session" : "sessions"}`,
      completed: "Completed",
      inProgress: "In progress",
      roundStats: (resolved, total, correct) =>
        `${resolved}/${total} resolved · ${correct} solved correctly`,
      reviewRound: "Review round",
      continueRound: "Continue",
      originalNotesHeading: "Original Study Notes",
      verifiedExcerpts: (count) =>
        `${count} verified ${count === 1 ? "excerpt" : "excerpts"}`,
    },
  },
  id: {
    nav: {
      samples: "Sampel",
      howItWorks: "Cara Kerja",
      library: "Perpustakaan",
      tryFree: "Coba Gratis",
    },
    hero: {
      headlineLine1: "Berhenti Membaca Ulang.",
      headlineLine2: "Buktikan Pemahamanmu.",
      subtitle:
        "Ubah catatan belajar atau PDF menjadi kuis diagnostik bersitasi sumber, tangkap miskonsepsi keyakinan tinggi, dan pahami konsep lewat petunjuk Sokratik 2 tahap.",
      cta: "Mulai Kuis Sampel",
      notebookTag: "Buku Catatan",
      notebookConcepts: "4 konsep",
      notebookMastery: "84% dikuasai",
      notebookFooter: "Active recall bersitasi sumber",
      verifiedLabel: "Terverifikasi di catatan",
      confidenceLabel: "Keyakinan:",
      sure: "Yakin",
      unsure: "Ragu",
      hintTag: "Petunjuk Sokratik · Tahap 1",
    },
    ingestion: {
      heading: "Mulai Sesi Diagnostik",
      subheading:
        "Geser atau klik buku catatan sampel di bawah, tempel catatan kuliahmu, atau unggah PDF berbasis teks.",
      tabSample: "Coba Sampel",
      tabPaste: "Tempel Catatan",
      tabPdf: "Unggah PDF",
      buildingTitle: "Menyusun sesi diagnostikmu",
      steps: [
        "Mengekstrak & membersihkan materi belajar",
        "Mengidentifikasi konsep inti yang diujikan",
        "Membuat soal diagnostik bersitasi sumber",
      ],
      railDragHint: "Geser, scroll, atau klik buku catatan untuk memilih",
      startDiagnostic: "Mulai diagnostik",
      selectNotebook: "Pilih catatan",
      startSampleQuiz: "Mulai Kuis Sampel",
      pasteTitleLabel: "Judul sesi belajar",
      optional: "(opsional)",
      pasteTitlePlaceholder:
        "mis. Termodinamika Bab 3 atau Deadlock Sistem Operasi",
      pasteNotesLabel: "Catatan belajar (Bahasa Indonesia atau Inggris)",
      pasteNotesPlaceholder:
        "Tempel minimal 500 karakter catatan kuliah, rangkuman buku, atau bahan ujian...",
      pasteNeedMore: (remaining) =>
        `Tambahkan ${remaining.toLocaleString()} karakter lagi untuk membuat kuis diagnostik.`,
      pasteReady:
        "Siap — bahasa soal otomatis menyesuaikan dengan bahasa catatanmu.",
      pasteSubmit: "Buat Kuis Diagnostik",
      pdfTitlePlaceholder: "mis. Kuliah 4 — Kebijakan Moneter",
      pdfDropPrefix: "Tarik PDF berbasis teks ke sini, atau",
      pdfBrowse: "pilih berkas",
      pdfLimitHint:
        "Maks 5 MB · PDF hasil scan/gambar akan ditolak dengan pesan jelas",
      pdfReady: "PDF siap diproses",
      pdfChange: "Pilih berkas lain",
      pdfSubmit: "Ekstrak & Buat Kuis",
      recentHeading: "Catatan Belajar Terakhirmu",
      recentSavedHint: "Tersimpan di sesi browser ini",
      masteryLabel: "Penguasaan",
      conceptsUnit: "konsep",
      roundUnit: (count) => `${count} ronde`,
      misconceptionUnit: (count) => `${count} miskonsepsi`,
      continueQuiz: "Lanjutkan kuis",
      openQuiz: "Buka kuis",
      masteryDashboard: "Dasbor penguasaan",
    },
    howItWorks: {
      kicker: "Cara Kerja RecallLoop",
      heading: "Dirancang sebagai siklus umpan balik diagnostik, bukan sekadar chat.",
      steps: [
        {
          num: "01",
          title: "Soal Bersitasi Sumber",
          body: "Setiap soal ditopang kutipan verbatim yang diverifikasi langsung terhadap catatan belajarmu.",
        },
        {
          num: "02",
          title: "Cek Keyakinan Jawaban",
          body: "Pasangkan setiap jawaban dengan Yakin atau Ragu untuk langsung menangkap miskonsepsi berbahaya.",
        },
        {
          num: "03",
          title: "Tutor Sokratik 2 Tahap",
          body: "Jawaban salah memicu petunjuk bertahap secara streaming agar kamu menalar sendiri, bukan disuapi jawaban.",
        },
        {
          num: "04",
          title: "Uji Ulang Titik Lemah",
          body: "Mesin penguasaan deterministik melacak tiap konsep dan membuat ronde baru khusus area terlemah.",
        },
      ],
      footerNote:
        "RecallLoop · Mesin Active-Recall Diagnostik & Tutor Sokratik",
      backToTop: "Kembali ke atas ↑",
    },
    workspace: {
      home: "Beranda",
      quiz: "Kuis",
      mastery: "Penguasaan",
      notes: "Catatan",
      returnToQuiz: "Kembali ke Kuis",
    },
    quiz: {
      questionOf: (current, total) => `Soal ${current} dari ${total}`,
      diagnosticRound: (num) => `Ronde Diagnostik ${num}`,
      retestRound: (num) => `Uji Ulang Titik Lemah #${num}`,
      shortcutsHint: "1–4 pilih · Enter kirim",
      tried: "Dicoba",
      confidenceLabel: "Keyakinan:",
      sure: "Yakin",
      unsure: "Ragu",
      submitAnswer: "Kirim Jawaban",
      noQuestions: "Tidak ada soal pada ronde ini.",
      goToDashboard: "Buka dasbor penguasaan",
      correct: "Benar!",
      correctAfterHints: (count) => `Benar setelah ${count} petunjuk`,
      answerRevealed: (letter) => `Jawaban dibuka: Opsi ${letter}`,
      nextQuestion: "Soal Berikutnya",
      viewDashboard: "Lihat Dasbor Penguasaan",
    },
    tutor: {
      misconceptionTitle: (letter) =>
        `Miskonsepsi keyakinan tinggi terdeteksi (Opsi ${letter})`,
      wrongTitle: (letter) => `Belum tepat (Opsi ${letter})`,
      guidedRecall: "Penalaran Terbimbing",
      subtitle:
        "Nalar ulang konsepnya lewat petunjuk Sokratik bertahap, pilih opsi lain untuk mencoba lagi, atau buka jawaban bersitasi.",
      stage1Label: "Petunjuk Sokratik · Tahap 1",
      stage2Label: "Petunjuk Lebih Dalam · Tahap 2",
      getStage1: "Minta Petunjuk Sokratik (Tahap 1)",
      getStage2: "Petunjuk Lebih Dalam (Tahap 2)",
      revealAnswer: "Buka Jawaban & Kutipan",
    },
    citation: {
      heading: "Kutipan Sumber",
      verified: "Terverifikasi di catatan",
      paraphrased: "Parafrasa",
    },
    dashboard: {
      reportKicker: (concepts, rounds) =>
        `Laporan Penguasaan Konsep · ${concepts} konsep · ${rounds} ronde`,
      readinessLabel: "Kesiapan Diagnostik",
      acrossConcepts: (count) => `dari ${count} konsep`,
      statusLabels: {
        mastered: "Dikuasai",
        developing: "Berkembang",
        weak: "Lemah",
        misconception: "Miskonsepsi",
        untested: "Belum Diuji",
      },
      allMasteredTitle: "Semua konsep telah dikuasai",
      allMasteredBody:
        "Seluruh konsep mencapai penguasaan ≥80% tanpa membuka jawaban.",
      practiceAgain: "Latih Ulang Ronde 1",
      retestWeak: (count) => `Uji Ulang Konsep Lemah (${count})`,
      generatingRetest: "Menyusun ronde uji ulang...",
      retestSubtitle: "Soal baru khusus miskonsepsi & konsep terlemah",
      breakdownHeading: "Rincian Konsep",
      orderedByUrgency: "Diurutkan berdasarkan urgensi",
      attemptUnit: (count) => `${count} percobaan`,
      masteryLabel: "Penguasaan",
      highConfidenceMisconception: (count) =>
        `${count} miskonsepsi keyakinan tinggi`,
      roundHistoryHeading: "Riwayat Ronde",
      sessionUnit: (count) => `${count} sesi`,
      completed: "Selesai",
      inProgress: "Berlangsung",
      roundStats: (resolved, total, correct) =>
        `${resolved}/${total} selesai · ${correct} dijawab benar`,
      reviewRound: "Tinjau ronde",
      continueRound: "Lanjutkan",
      originalNotesHeading: "Catatan Belajar Asli",
      verifiedExcerpts: (count) => `${count} kutipan terverifikasi`,
    },
  },
};
