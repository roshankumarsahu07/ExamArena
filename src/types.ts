export interface Subject {
  id: string;
  name: string;
  description: string;
}

export interface Exam {
  id: string;
  name: string;
}

export interface Question {
  id: number;
  subjectId: string;
  question: string;
  options: string[];
  answer: string;
  exams?: string[];
  imageUrl?: string;
  year?: number;
}

export interface AnswerReviewItem {
  questionId: number;
  questionText: string;
  options: string[];
  correctAnswer: string;
  selectedAnswer: string | null;
  isCorrect: boolean;
  timeTaken: number;
  imageUrl?: string;
  year?: number;
}

export interface QuizResult {
  id: string;
  studentName: string;
  subjectId: string;
  subjectName: string;
  totalQuestions: number;
  attemptedQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  skippedQuestions: number;
  finalScore: number;
  percentage: number;
  passFailStatus: "Pass" | "Fail";
  testDate: string;
  negativeMarking: boolean;
  answersReview: AnswerReviewItem[];
  examName?: string;
}

export interface Student {
  id: string;
  name: string;
  dateRegistered: string;
}
