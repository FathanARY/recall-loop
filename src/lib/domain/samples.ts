import type { StudyLanguage } from "./language";

export interface SampleStudyMaterial {
  key: string;
  title: string;
  category: string;
  language: StudyLanguage;
  description: string;
  estimatedMinutes: number;
  content: string;
}

export const SAMPLE_STUDY_MATERIALS: readonly SampleStudyMaterial[] = [
  {
    key: "utbk-biologi-fotosintesis",
    title: "Fotosintesis & Respirasi Seluler (UTBK Biologi)",
    category: "UTBK Biology",
    language: "id",
    description:
      "Reaksi terang, siklus Calvin, glikolisis, siklus Krebs, dan rantai transpor elektron.",
    estimatedMinutes: 4,
    content: `Fotosintesis merupakan proses anabolisme pada tumbuhan berklorofil yang mengubah energi cahaya menjadi energi kimia dalam bentuk glukosa. Proses ini berlangsung di dalam organel kloroplas dan terbagi menjadi dua tahap utama, yaitu reaksi terang dan reaksi gelap (siklus Calvin).

Reaksi terang terjadi di membran tilakoid yang mengandung klorofil serta fotosistem I (P700) dan fotosistem II (P680). Pada tahap ini terjadi fotolisis air (H2O) yang menghasilkan oksigen (O2), ion hidrogen, dan elektron. Aliran elektron non-siklik menghasilkan energi berupa ATP dan molekul pembawa elektron NADPH yang akan digunakan pada tahap berikutnya. Sementara itu, fosforilasi siklik hanya melibatkan fotosistem I dan hanya menghasilkan ATP tanpa melepaskan oksigen maupun membentuk NADPH.

Reaksi gelap atau siklus Calvin berlangsung di stroma kloroplas dan tidak membutuhkan cahaya secara langsung, namun sangat bergantung pada pasokan ATP dan NADPH dari reaksi terang. Tahap fiksasi karbon menggunakan enzim RuBisCO untuk mengikat CO2 ke senyawa RuBP (5 karbon) sehingga terbentuk senyawa tidak stabil yang segera terpecah menjadi dua molekul 3-PGA. Selanjutnya terjadi tahap reduksi untuk menghasilkan G3P yang digunakan sebagai bahan pembentuk glukosa, serta tahap regenerasi RuBP agar siklus dapat terus berlangsung.

Berbeda dengan fotosintesis, respirasi seluler aerob adalah proses katabolisme yang memecah glukosa menjadi CO2, H2O, dan ATP di sitoplasma serta mitokondria. Tahap pertama adalah glikolisis di sitoplasma yang mengubah 1 molekul glukosa (6C) menjadi 2 molekul asam piruvat (3C), dengan hasil bersih 2 ATP dan 2 NADH tanpa memerlukan oksigen.

Setelah itu terjadi dekarboksilasi oksidatif di matriks mitokondria yang mengubah 2 asam piruvat menjadi 2 asetil-KoA, 2 NADH, dan 2 CO2. Kemudian siklus Krebs berlangsung di matriks mitokondria dan menghasilkan 2 ATP, 6 NADH, 2 FADH2, serta 4 CO2 untuk setiap molekul glukosa. Tahap terakhir sekaligus penghasil energi terbesar adalah rantai transpor elektron di membran dalam (krista) mitokondria, di mana oksigen berperan sebagai akseptor elektron terakhir membentuk air (H2O) dan menghasilkan sekitar 28 hingga 34 ATP melalui proses kemiosmosis.`,
  },
  {
    key: "utbk-ekonomi-makro",
    title: "Inflasi, Kebijakan Moneter & Fiskal (Makroekonomi)",
    category: "Macroeconomics",
    language: "id",
    description:
      "Penyebab inflasi, instrumen Bank Sentral, serta perbedaan kebijakan fiskal ekspansif dan kontraktif.",
    estimatedMinutes: 4,
    content: `Inflasi adalah kenaikan harga barang dan jasa secara umum dan terus-menerus dalam periode tertentu yang menyebabkan daya beli uang menurun. Berdasarkan sumber pemicunya, inflasi terbagi menjadi demand-pull inflation dan cost-push inflation. Demand-pull inflation terjadi ketika permintaan agregat tumbuh lebih cepat dibandingkan kapasitas produksi perekonomian sehingga harga terdorong naik. Sebaliknya, cost-push inflation muncul akibat kenaikan biaya produksi, misalnya lonjakan harga bahan baku atau energi yang menggeser kurva penawaran agregat ke kiri.

Untuk menjaga stabilitas harga dan nilai tukar, Bank Sentral menjalankan kebijakan moneter melalui empat instrumen utama. Operasi Pasar Terbuka (OPT) dilakukan dengan menjual atau membeli Surat Berharga Negara (SBN); untuk meredam inflasi, Bank Sentral menjual SBN agar jumlah uang beredar berkurang. Politik diskonto mengatur tingkat suku bunga acuan; menaikkan suku bunga mendorong masyarakat menabung dan menahan laju kredit konsumsi maupun investasi.

Instrumen ketiga adalah Giro Wajib Minimum (GWM), yaitu persentase dana pihak ketiga yang wajib disimpan bank umum di Bank Sentral. Kenaikan GWM mempersempit kapasitas bank menyalurkan pinjaman sehingga menekan peredaran uang. Instrumen keempat adalah imbauan moral kepada perbankan agar lebih berhati-hati dalam penyaluran kredit ke sektor yang rawan memicu gelembung harga.

Sementara itu, pemerintah mengelola kebijakan fiskal melalui perubahan belanja negara dan tarif pajak dalam APBN. Kebijakan fiskal ekspansif diterapkan saat resesi dengan cara meningkatkan belanja pemerintah atau menurunkan pajak untuk merangsang permintaan agregat. Sebaliknya, kebijakan fiskal kontraktif dilakukan saat perekonomian mengalami overheating atau inflasi tinggi dengan memangkas belanja negara atau menaikkan tarif pajak.

Perbedaan penting keduanya terletak pada pengambil keputusan dan jalur dampaknya: kebijakan moneter dikendalikan oleh Bank Sentral melalui jumlah uang beredar dan suku bunga dengan efek yang relatif cepat terhadap sektor keuangan, sedangkan kebijakan fiskal diputuskan oleh pemerintah bersama parlemen melalui anggaran dan memiliki dampak langsung pada permintaan barang serta layanan publik meskipun proses legislasinya cenderung lebih lambat.`,
  },
  {
    key: "cs-algorithms-structures",
    title: "Algorithms & Data Structures Fundamentals",
    category: "Computer Science",
    language: "en",
    description:
      "Big-O complexity, hash tables, binary search trees, heaps, and BFS vs DFS graph traversal.",
    estimatedMinutes: 4,
    content: `Asymptotic notation describes how an algorithm's runtime or memory grows as the input size n increases, ignoring constant factors and lower-order terms. Big-O notation expresses an upper bound on growth rate: O(1) indicates constant time independent of n, O(log n) halves the search space each step as in binary search, O(n) scales linearly, O(n log n) is optimal for comparison-based sorting like merge sort, and O(n^2) appears in nested loops such as insertion sort in the worst case.

Hash tables map keys to array buckets using a hash function, delivering O(1) average-case lookup, insertion, and deletion. However, collisions occur when two distinct keys hash to the same index. Two primary resolution strategies are separate chaining, where each bucket stores a linked list or dynamic array of colliding entries, and open addressing, which probes alternative slots such as linear probing. If the load factor grows too large without resizing and rehashing, performance degrades toward O(n) in the worst case.

A Binary Search Tree (BST) maintains the invariant that every key in a node's left subtree is smaller than the node's key and every key in its right subtree is larger. On a balanced BST with height O(log n), search and insertion run in O(log n) time. If keys are inserted in strictly sorted order without self-balancing rotations (such as AVL or Red-Black trees), the BST degenerates into a linked list with O(n) height and lookup cost.

A binary heap is a complete binary tree typically stored inside a flat array that satisfies the heap property: in a min-heap, every parent key is less than or equal to its children, enabling O(1) inspection of the minimum element and O(log n) insertion and extraction. Because of this guarantee, heaps are the standard implementation behind priority queues and Dijkstra's shortest-path algorithm.

For graph traversal, Breadth-First Search (BFS) uses a FIFO queue to explore vertices layer by layer, which guarantees finding the shortest path in unweighted graphs in O(V + E) time. Depth-First Search (DFS) uses a stack or recursion to follow one path as far as possible before backtracking; DFS is ideal for cycle detection, topological sorting of directed acyclic graphs (DAGs), and finding strongly connected components.`,
  },
];

export function getSampleByKey(key: string): SampleStudyMaterial | undefined {
  return SAMPLE_STUDY_MATERIALS.find((sample) => sample.key === key);
}