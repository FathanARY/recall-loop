import type { StudyLanguage } from "@/lib/domain/language";
import type {
  GeneratedConcept,
  GeneratedDiagnosticQuiz,
  GeneratedQuestion,
  GeneratedRetestQuiz,
} from "./schemas";

interface MockPreset {
  matchKey: string;
  quiz: GeneratedDiagnosticQuiz;
  retestPool: GeneratedQuestion[];
}

const MOCK_PRESETS: readonly MockPreset[] = [
  {
    matchKey: "fotosintesis merupakan proses anabolisme",
    quiz: {
      title: "Fotosintesis & Respirasi Seluler (UTBK Biologi)",
      concepts: [
        {
          name: "Reaksi Terang",
          summary:
            "Berlangsung di membran tilakoid, menghasilkan O2, ATP, dan NADPH melalui fotolisis air dan aliran elektron.",
        },
        {
          name: "Siklus Calvin",
          summary:
            "Berlangsung di stroma kloroplas, memfiksasi CO2 menggunakan RuBisCO dan bergantung pada ATP serta NADPH.",
        },
        {
          name: "Glikolisis",
          summary:
            "Tahap anaerob di sitoplasma yang memecah 1 glukosa menjadi 2 piruvat, menghasilkan 2 ATP bersih dan 2 NADH.",
        },
        {
          name: "Rantai Transpor Elektron",
          summary:
            "Berlangsung di krista mitokondria dengan O2 sebagai akseptor elektron terakhir untuk menghasilkan 28-34 ATP.",
        },
      ],
      questions: [
        {
          conceptIndex: 0,
          prompt:
            "Apa perbedaan hasil utama antara fosforilasi siklik dan aliran elektron non-siklik pada reaksi terang?",
          options: [
            "Fosforilasi siklik hanya melibatkan fotosistem I dan hanya menghasilkan ATP tanpa O2 maupun NADPH",
            "Fosforilasi siklik memecah molekul air sehingga menghasilkan oksigen dalam jumlah lebih besar",
            "Aliran non-siklik hanya berlangsung di stroma dan langsung membentuk glukosa",
            "Fosforilasi siklik membutuhkan RuBisCO untuk mengikat CO2 secara langsung",
          ],
          correctIndex: 0,
          explanation:
            "Fosforilasi siklik hanya menggunakan fotosistem I dan memproduksi ATP saja, tanpa fotolisis air sehingga tidak melepaskan O2 maupun membentuk NADPH.",
          sourceQuote:
            "Sementara itu, fosforilasi siklik hanya melibatkan fotosistem I dan hanya menghasilkan ATP tanpa melepaskan oksigen maupun membentuk NADPH.",
        },
        {
          conceptIndex: 1,
          prompt:
            "Mengapa siklus Calvin tidak dapat berjalan terus-menerus dalam gelap total meskipun tidak menyerap cahaya secara langsung?",
          options: [
            "Karena enzim RuBisCO rusak permanen tanpa cahaya hijau",
            "Karena tetap bergantung pada pasokan ATP dan NADPH dari reaksi terang",
            "Karena stroma tidak mengandung molekul CO2 saat malam hari",
            "Karena regenerasi RuBP membutuhkan fotolisis air di sitoplasma",
          ],
          correctIndex: 1,
          explanation:
            "Siklus Calvin disebut reaksi gelap bukan karena terjadi di tempat gelap, melainkan tidak memakai cahaya langsung namun memerlukan ATP dan NADPH dari reaksi terang.",
          sourceQuote:
            "Reaksi gelap atau siklus Calvin berlangsung di stroma kloroplas dan tidak membutuhkan cahaya secara langsung, namun sangat bergantung pada pasokan ATP dan NADPH dari reaksi terang.",
        },
        {
          conceptIndex: 2,
          prompt:
            "Di manakah glikolisis berlangsung dan berapakah hasil bersih ATP per satu molekul glukosa?",
          options: [
            "Di matriks mitokondria dengan hasil 28-34 ATP",
            "Di membran tilakoid dengan hasil 6 NADH",
            "Di sitoplasma dengan hasil bersih 2 ATP dan 2 NADH tanpa oksigen",
            "Di krista mitokondria dengan hasil 2 asetil-KoA",
          ],
          correctIndex: 2,
          explanation:
            "Glikolisis adalah tahap pertama respirasi yang terjadi di sitoplasma secara anaerob dan menghasilkan hasil bersih 2 ATP serta 2 NADH.",
          sourceQuote:
            "Tahap pertama adalah glikolisis di sitoplasma yang mengubah 1 molekul glukosa (6C) menjadi 2 molekul asam piruvat (3C), dengan hasil bersih 2 ATP dan 2 NADH tanpa memerlukan oksigen.",
        },
        {
          conceptIndex: 3,
          prompt:
            "Molekul apa yang bertindak sebagai akseptor elektron terakhir pada rantai transpor elektron di mitokondria?",
          options: [
            "Karbon dioksida (CO2) yang membentuk glukosa",
            "Asam piruvat yang direduksi menjadi etanol",
            "RuBP di dalam stroma kloroplas",
            "Oksigen (O2) yang membentuk air (H2O)",
          ],
          correctIndex: 3,
          explanation:
            "Pada tahap akhir respirasi aerob di krista mitokondria, oksigen menangkap elektron terakhir bersama ion hidrogen untuk membentuk air (H2O).",
          sourceQuote:
            "Tahap terakhir sekaligus penghasil energi terbesar adalah rantai transpor elektron di membran dalam (krista) mitokondria, di mana oksigen berperan sebagai akseptor elektron terakhir membentuk air (H2O)",
        },
        {
          conceptIndex: 1,
          prompt:
            "Peran enzim RuBisCO pada tahap fiksasi karbon dalam siklus Calvin adalah...",
          options: [
            "Mengikat CO2 ke senyawa RuBP (5 karbon) hingga terpecah menjadi dua 3-PGA",
            "Mengubah asam piruvat menjadi asetil-KoA di matriks mitokondria",
            "Memecah molekul air untuk menghasilkan proton dan oksigen",
            "Mentranspor NADH melintasi membran krista mitokondria",
          ],
          correctIndex: 0,
          explanation:
            "RuBisCO mengkatalisis pengikatan CO2 pada RuBP (5C) membentuk intermediat tidak stabil yang segera terpecah menjadi dua molekul 3-PGA.",
          sourceQuote:
            "Tahap fiksasi karbon menggunakan enzim RuBisCO untuk mengikat CO2 ke senyawa RuBP (5 karbon) sehingga terbentuk senyawa tidak stabil yang segera terpecah menjadi dua molekul 3-PGA.",
        },
      ],
    },
    retestPool: [
      {
        conceptIndex: 0,
        prompt:
          "Pada membran tilakoid, proses pemecahan H2O menjadi oksigen, ion hidrogen, dan elektron disebut...",
        options: [
          "Fotolisis air pada reaksi terang",
          "Kemiosmosis di matriks mitokondria",
          "Dekarboksilasi oksidatif piruvat",
          "Fiksasi karbon oleh RuBisCO",
        ],
        correctIndex: 0,
        explanation:
          "Fotolisis air terjadi pada reaksi terang di membran tilakoid dan menghasilkan O2, H+, serta elektron.",
        sourceQuote:
          "Pada tahap ini terjadi fotolisis air (H2O) yang menghasilkan oksigen (O2), ion hidrogen, dan elektron.",
      },
      {
        conceptIndex: 0,
        prompt:
          "Produk pembawa energi dan elektron dari aliran elektron non-siklik untuk siklus Calvin adalah...",
        options: [
          "Asam piruvat dan CO2",
          "ATP dan NADPH",
          "FADH2 dan asetil-KoA",
          "Glukosa dan O2",
        ],
        correctIndex: 1,
        explanation:
          "Aliran elektron non-siklik membentuk ATP dan NADPH yang menjadi sumber energi dan reduktor bagi siklus Calvin.",
        sourceQuote:
          "Aliran elektron non-siklik menghasilkan energi berupa ATP dan molekul pembawa elektron NADPH yang akan digunakan pada tahap berikutnya.",
      },
      {
        conceptIndex: 0,
        prompt:
          "Di organel manakah fotosistem I (P700) dan fotosistem II (P680) ditemukan?",
        options: [
          "Sitoplasma sel tumbuhan",
          "Membran dalam (krista) mitokondria",
          "Membran tilakoid dalam kloroplas",
          "Matriks mitokondria",
        ],
        correctIndex: 2,
        explanation:
          "Kedua fotosistem tertanam di membran tilakoid kloroplas untuk menyerap energi cahaya pada reaksi terang.",
        sourceQuote:
          "Reaksi terang terjadi di membran tilakoid yang mengandung klorofil serta fotosistem I (P700) dan fotosistem II (P680).",
      },
    ],
  },
  {
    matchKey: "inflasi adalah kenaikan harga barang dan jasa",
    quiz: {
      title: "Inflasi, Kebijakan Moneter & Fiskal",
      concepts: [
        {
          name: "Jenis Inflasi",
          summary:
            "Perbedaan demand-pull inflation akibat lonjakan permintaan agregat dan cost-push inflation akibat kenaikan biaya produksi.",
        },
        {
          name: "Operasi Pasar Terbuka",
          summary:
            "Instrumen Bank Sentral menjual atau membeli Surat Berharga Negara (SBN) untuk mengatur jumlah uang beredar.",
        },
        {
          name: "Giro Wajib Minimum",
          summary:
            "Persentase dana pihak ketiga yang wajib disimpan bank umum di Bank Sentral untuk mengontrol kapasitas kredit.",
        },
        {
          name: "Kebijakan Fiskal",
          summary:
            "Pengelolaan belanja negara dan tarif pajak oleh pemerintah untuk merangsang atau mendinginkan perekonomian.",
        },
      ],
      questions: [
        {
          conceptIndex: 0,
          prompt:
            "Lonjakan harga bahan baku energi yang menggeser kurva penawaran agregat ke kiri memicu jenis inflasi apa?",
          options: [
            "Cost-push inflation",
            "Demand-pull inflation",
            "Deflasi struktural",
            "Inflasi suku bunga acuan",
          ],
          correctIndex: 0,
          explanation:
            "Cost-push inflation muncul ketika biaya produksi meningkat sehingga penawaran agregat bergeser ke kiri dan harga naik.",
          sourceQuote:
            "Sebaliknya, cost-push inflation muncul akibat kenaikan biaya produksi, misalnya lonjakan harga bahan baku atau energi yang menggeser kurva penawaran agregat ke kiri.",
        },
        {
          conceptIndex: 1,
          prompt:
            "Tindakan apa yang dilakukan Bank Sentral dalam Operasi Pasar Terbuka untuk meredam inflasi tinggi?",
          options: [
            "Membeli SBN agar likuiditas perbankan meningkat",
            "Menjual SBN agar jumlah uang beredar berkurang",
            "Menurunkan pajak penghasilan melalui APBN",
            "Menghapus seluruh cadangan wajib bank umum",
          ],
          correctIndex: 1,
          explanation:
            "Menjual SBN menarik uang dari peredaran sehingga mengurangi tekanan inflasi.",
          sourceQuote:
            "Operasi Pasar Terbuka (OPT) dilakukan dengan menjual atau membeli Surat Berharga Negara (SBN); untuk meredam inflasi, Bank Sentral menjual SBN agar jumlah uang beredar berkurang.",
        },
        {
          conceptIndex: 2,
          prompt:
            "Bagaimana dampak kenaikan Giro Wajib Minimum (GWM) terhadap kemampuan bank umum menyalurkan kredit?",
          options: [
            "Memperbesar kapasitas pinjaman karena modal bertambah",
            "Tidak memengaruhi jumlah uang beredar di masyarakat",
            "Mempersempit kapasitas penyaluran pinjaman sehingga menekan peredaran uang",
            "Langsung menurunkan tarif pajak korporasi",
          ],
          correctIndex: 2,
          explanation:
            "Kenaikan GWM memaksa bank menahan dana lebih besar di Bank Sentral sehingga ruang penyaluran kredit menyempit.",
          sourceQuote:
            "Kenaikan GWM mempersempit kapasitas bank menyalurkan pinjaman sehingga menekan peredaran uang.",
        },
        {
          conceptIndex: 3,
          prompt:
            "Langkah kebijakan fiskal ekspansif yang tepat ketika ekonomi mengalami resesi adalah...",
          options: [
            "Memangkas belanja pemerintah dan menaikkan pajak",
            "Menjual SBN dan menaikkan suku bunga acuan",
            "Menaikkan GWM agar bank menahan kredit",
            "Meningkatkan belanja pemerintah atau menurunkan pajak untuk merangsang permintaan agregat",
          ],
          correctIndex: 3,
          explanation:
            "Kebijakan fiskal ekspansif menggunakan peningkatan belanja negara atau pemotongan pajak untuk mendorong permintaan saat resesi.",
          sourceQuote:
            "Kebijakan fiskal ekspansif diterapkan saat resesi dengan cara meningkatkan belanja pemerintah atau menurunkan pajak untuk merangsang permintaan agregat.",
        },
        {
          conceptIndex: 3,
          prompt:
            "Mengapa efek kebijakan fiskal cenderung lebih lambat diterapkan dibandingkan kebijakan moneter?",
          options: [
            "Karena diputuskan pemerintah bersama parlemen melalui proses legislasi anggaran",
            "Karena tidak menggunakan instrumen belanja atau pajak sama sekali",
            "Karena dikendalikan langsung oleh bank umum swasta setiap hari",
            "Karena hanya berlaku pada saat deflasi impor",
          ],
          correctIndex: 0,
          explanation:
            "Perubahan APBN memerlukan persetujuan pemerintah dan parlemen sehingga proses legislasinya lebih lambat dibanding keputusan suku bunga Bank Sentral.",
          sourceQuote:
            "sedangkan kebijakan fiskal diputuskan oleh pemerintah bersama parlemen melalui anggaran dan memiliki dampak langsung pada permintaan barang serta layanan publik meskipun proses legislasinya cenderung lebih lambat.",
        },
      ],
    },
    retestPool: [
      {
        conceptIndex: 0,
        prompt:
          "Ketika permintaan agregat tumbuh jauh lebih cepat daripada kapasitas produksi, inflasi yang muncul disebut...",
        options: [
          "Demand-pull inflation",
          "Cost-push inflation",
          "Kontraksi fiskal",
          "Operasi pasar tertutup",
        ],
        correctIndex: 0,
        explanation:
          "Demand-pull inflation disebabkan oleh kelebihan permintaan agregat dibanding kapasitas produksi.",
        sourceQuote:
          "Demand-pull inflation terjadi ketika permintaan agregat tumbuh lebih cepat dibandingkan kapasitas produksi perekonomian sehingga harga terdorong naik.",
      },
      {
        conceptIndex: 0,
        prompt:
          "Salah satu dampak langsung inflasi yang berlangsung terus-menerus terhadap uang adalah...",
        options: [
          "Kenaikan kapasitas kredit bank secara otomatis",
          "Penurunan daya beli uang",
          "Penurunan harga seluruh jasa publik",
          "Penghapusan suku bunga acuan",
        ],
        correctIndex: 1,
        explanation:
          "Inflasi menurunkan nilai riil atau daya beli uang karena harga barang dan jasa naik terus-menerus.",
        sourceQuote:
          "Inflasi adalah kenaikan harga barang dan jasa secara umum dan terus-menerus dalam periode tertentu yang menyebabkan daya beli uang menurun.",
      },
      {
        conceptIndex: 0,
        prompt:
          "Jika Bank Sentral menaikkan suku bunga acuan melalui politik diskonto, perilaku apa yang didorong pada masyarakat?",
        options: [
          "Mempercepat pinjaman konsumsi jangka pendek",
          "Meminta pemerintah menurunkan tarif pajak",
          "Menabung dan menahan laju kredit konsumsi maupun investasi",
          "Menjual seluruh aset ke luar negeri",
        ],
        correctIndex: 2,
        explanation:
          "Suku bunga tinggi meningkatkan insentif menabung dan memperbesar biaya pinjaman sehingga laju kredit tertahan.",
        sourceQuote:
          "Politik diskonto mengatur tingkat suku bunga acuan; menaikkan suku bunga mendorong masyarakat menabung dan menahan laju kredit konsumsi maupun investasi.",
      },
    ],
  },
  {
    matchKey: "asymptotic notation describes how an algorithm",
    quiz: {
      title: "Algorithms & Data Structures Fundamentals",
      concepts: [
        {
          name: "Asymptotic Complexity",
          summary:
            "Big-O expresses upper-bound runtime/memory growth as input n increases, ignoring constants and lower-order terms.",
        },
        {
          name: "Hash Tables & Collisions",
          summary:
            "Average O(1) lookup degraded to O(n) without resizing; collisions resolved via separate chaining or open addressing.",
        },
        {
          name: "Binary Search Trees",
          summary:
            "Maintain left < node < right ordering; O(log n) when balanced, O(n) if degenerate without rotations.",
        },
        {
          name: "Heaps & Graph Traversal",
          summary:
            "Min-heaps back priority queues; BFS guarantees unweighted shortest paths while DFS suits DAG topological sort.",
        },
      ],
      questions: [
        {
          conceptIndex: 0,
          prompt:
            "Which Big-O bound is optimal for comparison-based sorting algorithms such as merge sort?",
          options: ["O(n log n)", "O(1)", "O(log n)", "O(n^2)"],
          correctIndex: 0,
          explanation:
            "Comparison-based sorting achieves an optimal O(n log n) growth rate, as seen in merge sort.",
          sourceQuote:
            "O(n log n) is optimal for comparison-based sorting like merge sort, and O(n^2) appears in nested loops such as insertion sort in the worst case.",
        },
        {
          conceptIndex: 1,
          prompt:
            "What happens to hash table lookup performance if the load factor grows too large without resizing and rehashing?",
          options: [
            "It improves to guaranteed O(1) worst-case time",
            "It degrades toward O(n) in the worst case",
            "It automatically converts into a balanced AVL tree",
            "Collisions become mathematically impossible",
          ],
          correctIndex: 1,
          explanation:
            "High load factors create long chains or probe sequences, degrading lookup from average O(1) toward worst-case O(n).",
          sourceQuote:
            "If the load factor grows too large without resizing and rehashing, performance degrades toward O(n) in the worst case.",
        },
        {
          conceptIndex: 2,
          prompt:
            "Inserting strictly sorted keys into a plain Binary Search Tree without self-balancing rotations causes it to...",
          options: [
            "Guarantee O(1) minimum lookup",
            "Maintain strict O(log n) height automatically",
            "Degenerate into a linked list with O(n) height and lookup cost",
            "Transform into a min-heap stored in a flat array",
          ],
          correctIndex: 2,
          explanation:
            "Strictly sorted insertions attach every node on one side, creating a degenerate linked list with O(n) height.",
          sourceQuote:
            "If keys are inserted in strictly sorted order without self-balancing rotations (such as AVL or Red-Black trees), the BST degenerates into a linked list with O(n) height and lookup cost.",
        },
        {
          conceptIndex: 3,
          prompt:
            "Which traversal guarantees finding the shortest path in an unweighted graph in O(V + E) time?",
          options: [
            "Insertion sort traversal",
            "Depth-First Search (DFS) using recursion",
            "Linear probing across hash buckets",
            "Breadth-First Search (BFS) using a FIFO queue",
          ],
          correctIndex: 3,
          explanation:
            "BFS visits vertices layer by layer using a FIFO queue, guaranteeing the shortest path in unweighted graphs.",
          sourceQuote:
            "Breadth-First Search (BFS) uses a FIFO queue to explore vertices layer by layer, which guarantees finding the shortest path in unweighted graphs in O(V + E) time.",
        },
        {
          conceptIndex: 3,
          prompt:
            "Why are binary min-heaps the standard implementation behind priority queues and Dijkstra's algorithm?",
          options: [
            "They offer O(1) minimum inspection and O(log n) insertion and extraction",
            "They sort all elements in linear O(n) time without comparisons",
            "They eliminate hash collisions using separate chaining",
            "They guarantee cycle detection in directed acyclic graphs",
          ],
          correctIndex: 0,
          explanation:
            "The min-heap invariant keeps the smallest element at the root for O(1) peek and O(log n) push/pop.",
          sourceQuote:
            "enabling O(1) inspection of the minimum element and O(log n) insertion and extraction. Because of this guarantee, heaps are the standard implementation behind priority queues and Dijkstra's shortest-path algorithm.",
        },
      ],
    },
    retestPool: [
      {
        conceptIndex: 0,
        prompt:
          "Which runtime growth rate halves the remaining search space on every step, as in binary search?",
        options: ["O(log n)", "O(n)", "O(n log n)", "O(n^2)"],
        correctIndex: 0,
        explanation:
          "Binary search discards half the search space each comparison, yielding O(log n) complexity.",
        sourceQuote:
          "O(log n) halves the search space each step as in binary search, O(n) scales linearly",
      },
      {
        conceptIndex: 0,
        prompt:
          "When analyzing asymptotic growth with Big-O notation, which elements are intentionally ignored?",
        options: [
          "The input size variable n",
          "Constant factors and lower-order terms",
          "Nested loops completely",
          "Worst-case execution paths",
        ],
        correctIndex: 1,
        explanation:
          "Asymptotic notation captures dominant growth rate by dropping constant factors and lower-order terms.",
        sourceQuote:
          "Asymptotic notation describes how an algorithm's runtime or memory grows as the input size n increases, ignoring constant factors and lower-order terms.",
      },
      {
        conceptIndex: 0,
        prompt:
          "Which Big-O complexity represents constant runtime independent of the input size n?",
        options: ["O(n)", "O(log n)", "O(1)", "O(n^2)"],
        correctIndex: 2,
        explanation: "O(1) means runtime does not scale with input size n.",
        sourceQuote: "O(1) indicates constant time independent of n",
      },
    ],
  },
];

function extractSentences(sourceText: string): string[] {
  const candidates = sourceText
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length >= 30 && sentence.length <= 260);

  if (candidates.length >= 3) {
    return candidates;
  }

  const chunks: string[] = [];
  const clean = sourceText.replace(/\s+/g, " ").trim();
  const sliceSize = Math.max(40, Math.floor(clean.length / 5));
  for (let i = 0; i < clean.length && chunks.length < 6; i += sliceSize) {
    const piece = clean.slice(i, Math.min(clean.length, i + sliceSize)).trim();
    if (piece.length >= 20) chunks.push(piece);
  }
  return chunks;
}

function buildGenericQuiz(
  sourceText: string,
  language: StudyLanguage,
  titleHint?: string,
): GeneratedDiagnosticQuiz {
  const sentences = extractSentences(sourceText);
  const pickSentence = (index: number): string =>
    sentences[index % Math.max(1, sentences.length)] ??
    sourceText.slice(0, 140);

  const concepts: GeneratedConcept[] =
    language === "id"
      ? [
          { name: "Konsep Inti 1", summary: pickSentence(0).slice(0, 220) },
          { name: "Konsep Inti 2", summary: pickSentence(1).slice(0, 220) },
          { name: "Konsep Inti 3", summary: pickSentence(2).slice(0, 220) },
        ]
      : [
          { name: "Core Concept 1", summary: pickSentence(0).slice(0, 220) },
          { name: "Core Concept 2", summary: pickSentence(1).slice(0, 220) },
          { name: "Core Concept 3", summary: pickSentence(2).slice(0, 220) },
        ];

  const questions: GeneratedQuestion[] = Array.from({ length: 5 }, (_, idx) => {
    const quote = pickSentence(idx);
    const shortSnippet = quote.slice(0, 85).replace(/[.]+$/, "");
    const conceptIndex = idx % concepts.length;
    if (language === "id") {
      return {
        conceptIndex,
        prompt: `Pernyataan manakah yang paling sesuai dengan materi pada bagian "${concepts[conceptIndex]?.name}" (#${idx + 1})?`,
        options: [
          `Materi menjelaskan: "${shortSnippet}"`,
          "Materi melarang penggunaan prinsip ini pada seluruh kondisi",
          "Topik ini tidak berhubungan dengan isi catatan belajar",
          "Catatan menyatakan konsep ini hanya berlaku sebelum abad ke-10",
        ],
        correctIndex: 0,
        explanation:
          "Pilihan yang benar sesuai langsung dengan kutipan sumber dari catatan yang diunggah.",
        sourceQuote: quote,
      };
    }

    return {
      conceptIndex,
      prompt: `Which statement accurately reflects the notes under "${concepts[conceptIndex]?.name}" (#${idx + 1})?`,
      options: [
        `The notes state: "${shortSnippet}"`,
        "The notes reject this mechanism in all recorded cases",
        "This concept is unrelated to the provided study text",
        "The notes argue this process requires zero preconditions",
      ],
      correctIndex: 0,
      explanation:
        "The correct option directly matches the grounded excerpt from your study notes.",
      sourceQuote: quote,
    };
  });

  return {
    title:
      titleHint?.trim() ||
      (language === "id" ? "Sesi Latihan Catatan" : "Study Notes Diagnostic"),
    concepts,
    questions,
  };
}

export function generateMockDiagnosticQuiz(params: {
  sourceText: string;
  language: StudyLanguage;
  titleHint?: string;
}): GeneratedDiagnosticQuiz {
  const lowered = params.sourceText.toLowerCase();
  const preset = MOCK_PRESETS.find((item) => lowered.includes(item.matchKey));
  if (preset) {
    return preset.quiz;
  }
  return buildGenericQuiz(params.sourceText, params.language, params.titleHint);
}

export function generateMockRetestQuiz(params: {
  sourceText: string;
  language: StudyLanguage;
  targetConcepts: readonly { name: string; summary: string; status: string }[];
  priorStems: readonly string[];
}): GeneratedRetestQuiz {
  const lowered = params.sourceText.toLowerCase();
  const preset = MOCK_PRESETS.find((item) => lowered.includes(item.matchKey));
  const priorSet = new Set(params.priorStems.map((s) => s.toLowerCase().trim()));

  if (preset) {
    const fresh = preset.retestPool.filter(
      (q) => !priorSet.has(q.prompt.toLowerCase().trim()),
    );
    const chosen = (fresh.length >= 3 ? fresh : preset.retestPool).slice(0, 3);
    return {
      questions: chosen.map((q, idx) => ({
        ...q,
        conceptIndex: idx % Math.max(1, params.targetConcepts.length),
      })),
    };
  }

  const sentences = extractSentences(params.sourceText);
  const questions: GeneratedQuestion[] = Array.from({ length: 3 }, (_, idx) => {
    const quote =
      sentences[(idx + 2) % Math.max(1, sentences.length)] ??
      params.sourceText.slice(0, 140);
    const conceptIndex = idx % Math.max(1, params.targetConcepts.length);
    const conceptName = params.targetConcepts[conceptIndex]?.name ?? "Concept";
    if (params.language === "id") {
      return {
        conceptIndex,
        prompt: `[Ulangi Konsep] Evaluasi pemahaman lanjutan untuk ${conceptName} (poin ${idx + 1}):`,
        options: [
          `Berdasarkan kutipan: "${quote.slice(0, 80)}"`,
          "Berlawanan sepenuhnya dengan fakta pada catatan",
          "Mengabaikan hubungan sebab-akibat yang dibahas",
          "Hanya berlaku di luar ruang lingkup materi ini",
        ],
        correctIndex: 0,
        explanation: "Pernyataan ini selaras dengan kutipan verifikasi sumber.",
        sourceQuote: quote,
      };
    }

    return {
      conceptIndex,
      prompt: `[Retest] Check your refined understanding of ${conceptName} (item ${idx + 1}):`,
      options: [
        `Directly grounded: "${quote.slice(0, 80)}"`,
        "Contradicts the stated mechanism in the notes",
        "Omits every condition described in the passage",
        "Applies only outside the scope of this topic",
      ],
      correctIndex: 0,
      explanation: "This answer matches the verbatim source excerpt.",
      sourceQuote: quote,
    };
  });

  return { questions };
}

export function buildMockSocraticHintText(params: {
  language: StudyLanguage;
  stage: 1 | 2;
  conceptName: string;
  options: readonly string[];
  selectedWrongIndex: number;
  sourceQuote: string;
}): string {
  const wrongLabel = ["A", "B", "C", "D"][params.selectedWrongIndex] ?? "A";
  const excerptPreview = params.sourceQuote.slice(0, 95).replace(/\s+\S*$/, "");

  if (params.language === "id") {
    if (params.stage === 1) {
      return `Pilihan ${wrongLabel} adalah jebakan umum pada konsep ${params.conceptName}. Coba berhenti sejenak: lokasi atau syarat utama apa yang sebenarnya disebutkan dalam catatan untuk proses ini? Bandingkan kembali mekanisme pada setiap opsi sebelum memilih ulang.`;
    }
    return `Petunjuk lebih spesifik untuk ${params.conceptName}: perhatikan bagian catatan yang menyinggung "${excerptPreview}...". Cocokkan detail kata kunci tersebut dengan keempat opsi untuk menemukan pernyataan yang paling akurat.`;
  }

  if (params.stage === 1) {
    return `Option ${wrongLabel} reflects a common misconception about ${params.conceptName}. Pause and check: what exact condition, location, or trade-off do your notes tie to this mechanism? Re-evaluate each option against that rule before trying again.`;
  }
  return `Closer clue for ${params.conceptName}: focus on the passage that discusses "${excerptPreview}...". Compare that specific relationship against the remaining choices to narrow down the accurate statement.`;
}

export async function* streamMockSocraticHint(params: {
  language: StudyLanguage;
  stage: 1 | 2;
  conceptName: string;
  options: readonly string[];
  selectedWrongIndex: number;
  sourceQuote: string;
  chunkDelayMs?: number;
}): AsyncGenerator<string> {
  const text = buildMockSocraticHintText(params);
  const tokens = text.split(/(\s+)/).filter((part) => part.length > 0);
  const delay = params.chunkDelayMs ?? 10;

  for (const token of tokens) {
    if (delay > 0) {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
    yield token;
  }
}
