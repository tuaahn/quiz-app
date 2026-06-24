export type Subject = { id: string; name: string };
export type Question = {
  id: string;
  question: string;
  A: string;
  B: string;
  C: string;
  D: string;
  correctAnswer: "A" | "B" | "C" | "D";
  explanation: string;
  chapterId?: string;
  passageId?: string;
};
export type Chapter = { id: string; name: string };
export type Passage = { id: string; title: string; text: string };
export type HistoryRecord = {
  id: string;
  categoryId: string;
  categoryName: string;
  score: number;
  total: number;
  wrongQuestionIds: string[];
  date: string;
  isPractice: boolean;
};
export type Bookmark = { categoryId: string; questionId: string };

const KEYS = {
  SUBJECTS: "quiz_subjects",
  QUESTIONS: "quiz_questions",
  CHAPTERS: "quiz_chapters",
  PASSAGES: "quiz_passages",
  HISTORY: "quiz_history",
  BOOKMARKS: "quiz_bookmarks",
};

const DEFAULT_SUBJECTS = [
  { id: "s1", name: "Tiếng Anh" },
  { id: "s2", name: "Toán học" },
];

const DEFAULT_QUESTIONS = {
  s1: [
    { id: "q1", question: "What is the capital of Vietnam?", A: "Hanoi", B: "Ho Chi Minh City", C: "Da Nang", D: "Hue", correctAnswer: "A", explanation: "Hanoi is the capital of Vietnam." },
    { id: "q2", question: "Choose the correct past tense of 'go'.", A: "goed", B: "went", C: "gone", D: "going", correctAnswer: "B", explanation: "The past tense of 'go' is 'went'." },
    { id: "q3", question: "Which word is a noun?", A: "quickly", B: "beautiful", C: "happiness", D: "run", correctAnswer: "C", explanation: "'Happiness' is a noun." },
    { id: "q4", question: "What does 'apple' mean in Vietnamese?", A: "Quả cam", B: "Quả táo", C: "Quả chuối", D: "Quả xoài", correctAnswer: "B", explanation: "'Apple' translates to 'Quả táo'." },
    { id: "q5", question: "Fill in the blank: She ___ to school every day.", A: "go", B: "goes", C: "going", D: "went", correctAnswer: "B", explanation: "With 'She', the present simple verb is 'goes'." },
  ],
  s2: [
    { id: "q6", question: "1 + 1 = ?", A: "1", B: "2", C: "3", D: "4", correctAnswer: "B", explanation: "1 + 1 equals 2." },
    { id: "q7", question: "5 x 5 = ?", A: "20", B: "25", C: "30", D: "35", correctAnswer: "B", explanation: "5 multiplied by 5 is 25." },
    { id: "q8", question: "What is 10 / 2?", A: "2", B: "3", C: "4", D: "5", correctAnswer: "D", explanation: "10 divided by 2 is 5." },
    { id: "q9", question: "Solve: 2x = 10", A: "x = 2", B: "x = 3", C: "x = 4", D: "x = 5", correctAnswer: "D", explanation: "Divide both sides by 2 to get x = 5." },
    { id: "q10", question: "What is the square root of 16?", A: "2", B: "4", C: "6", D: "8", correctAnswer: "B", explanation: "4 x 4 = 16, so the square root is 4." },
  ],
};

function getLocal<T>(key: string, defaultValue: T): T {
  const stored = localStorage.getItem(key);
  if (!stored) return defaultValue;
  try {
    return JSON.parse(stored) as T;
  } catch {
    return defaultValue;
  }
}

function setLocal<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function initializeData() {
  if (!localStorage.getItem(KEYS.SUBJECTS)) {
    setLocal(KEYS.SUBJECTS, DEFAULT_SUBJECTS);
    setLocal(KEYS.QUESTIONS, DEFAULT_QUESTIONS);
    setLocal(KEYS.CHAPTERS, {});
    setLocal(KEYS.PASSAGES, {});
    setLocal(KEYS.HISTORY, []);
    setLocal(KEYS.BOOKMARKS, []);
  }
}

export const Storage = {
  initializeData,
  getSubjects: () => getLocal<Subject[]>(KEYS.SUBJECTS, []),
  addSubject: (name: string) => {
    const subjects = Storage.getSubjects();
    const newSubject = { id: crypto.randomUUID(), name };
    setLocal(KEYS.SUBJECTS, [...subjects, newSubject]);
    return newSubject;
  },
  renameSubject: (id: string, name: string) => {
    const subjects = Storage.getSubjects();
    setLocal(KEYS.SUBJECTS, subjects.map(s => s.id === id ? { ...s, name } : s));
  },
  deleteSubject: (id: string) => {
    const subjects = Storage.getSubjects();
    setLocal(KEYS.SUBJECTS, subjects.filter(s => s.id !== id));

    const questions = Storage.getQuestionsDict();
    delete questions[id];
    setLocal(KEYS.QUESTIONS, questions);

    const chapters = Storage.getChaptersDict();
    delete chapters[id];
    setLocal(KEYS.CHAPTERS, chapters);

    const passages = Storage.getPassagesDict();
    delete passages[id];
    setLocal(KEYS.PASSAGES, passages);

    const history = Storage.getHistory();
    setLocal(KEYS.HISTORY, history.filter(h => h.categoryId !== id));

    const bookmarks = Storage.getBookmarks();
    setLocal(KEYS.BOOKMARKS, bookmarks.filter(b => b.categoryId !== id));
  },

  getQuestionsDict: () => getLocal<Record<string, Question[]>>(KEYS.QUESTIONS, {}),
  getQuestions: (categoryId: string) => Storage.getQuestionsDict()[categoryId] || [],
  saveQuestions: (categoryId: string, questions: Question[]) => {
    const dict = Storage.getQuestionsDict();
    dict[categoryId] = questions;
    setLocal(KEYS.QUESTIONS, dict);
  },

  getChaptersDict: () => getLocal<Record<string, Chapter[]>>(KEYS.CHAPTERS, {}),
  getChapters: (categoryId: string) => Storage.getChaptersDict()[categoryId] || [],
  saveChapters: (categoryId: string, chapters: Chapter[]) => {
    const dict = Storage.getChaptersDict();
    dict[categoryId] = chapters;
    setLocal(KEYS.CHAPTERS, dict);
  },

  getPassagesDict: () => getLocal<Record<string, Passage[]>>(KEYS.PASSAGES, {}),
  getPassages: (categoryId: string) => Storage.getPassagesDict()[categoryId] || [],
  savePassages: (categoryId: string, passages: Passage[]) => {
    const dict = Storage.getPassagesDict();
    dict[categoryId] = passages;
    setLocal(KEYS.PASSAGES, dict);
  },

  getHistory: () => getLocal<HistoryRecord[]>(KEYS.HISTORY, []),
  addHistory: (record: Omit<HistoryRecord, "id" | "date">) => {
    const history = Storage.getHistory();
    const newRecord: HistoryRecord = {
      ...record,
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
    };
    setLocal(KEYS.HISTORY, [newRecord, ...history]);
  },
  deleteHistoryBySubject: (categoryId: string) => {
    const history = Storage.getHistory();
    setLocal(KEYS.HISTORY, history.filter(h => h.categoryId !== categoryId));
  },
  clearHistory: () => setLocal(KEYS.HISTORY, []),

  getBookmarks: () => getLocal<Bookmark[]>(KEYS.BOOKMARKS, []),
  toggleBookmark: (categoryId: string, questionId: string) => {
    const bookmarks = Storage.getBookmarks();
    const index = bookmarks.findIndex(b => b.categoryId === categoryId && b.questionId === questionId);
    if (index >= 0) {
      setLocal(KEYS.BOOKMARKS, bookmarks.filter((_, i) => i !== index));
      return false;
    } else {
      setLocal(KEYS.BOOKMARKS, [...bookmarks, { categoryId, questionId }]);
      return true;
    }
  },
  isBookmarked: (categoryId: string, questionId: string) => {
    return Storage.getBookmarks().some(b => b.categoryId === categoryId && b.questionId === questionId);
  },
  clearBookmarks: () => setLocal(KEYS.BOOKMARKS, []),

  clearAll: () => {
    localStorage.clear();
  }
};
