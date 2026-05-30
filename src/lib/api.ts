import { Subject, Question, QuizResult, Student, Exam } from "../types";

export interface DashboardStats {
  totalSubjects: number;
  totalQuestions: number;
  totalStudents: number;
  totalTestsTaken: number;
  recentResults: QuizResult[];
}

export interface BulkUploadResponse {
  message: string;
  successCount: number;
  error?: string;
  issues?: string[];
}

// Custom wrapper to fetch safely with JSON content-type
async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const api = {
  // Subjects
  async getSubjects(): Promise<Subject[]> {
    return apiFetch<Subject[]>("/api/subjects");
  },
  
  async createSubject(name: string, description: string): Promise<Subject> {
    return apiFetch<Subject>("/api/subjects", {
      method: "POST",
      body: JSON.stringify({ name, description }),
    });
  },

  async updateSubject(id: string, name: string, description: string): Promise<Subject> {
    return apiFetch<Subject>(`/api/subjects/${id}`, {
      method: "PUT",
      body: JSON.stringify({ name, description }),
    });
  },

  async deleteSubject(id: string): Promise<{ message: string }> {
    return apiFetch<{ message: string }>(`/api/subjects/${id}`, {
      method: "DELETE",
    });
  },

  // Exams
  async getExams(): Promise<Exam[]> {
    return apiFetch<Exam[]>("/api/exams");
  },

  async createExam(name: string): Promise<Exam> {
    return apiFetch<Exam>("/api/exams", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  },

  async deleteExam(id: string): Promise<{ message: string }> {
    return apiFetch<{ message: string }>(`/api/exams/${id}`, {
      method: "DELETE",
    });
  },

  // Questions
  async getQuestions(subjectId?: string, search?: string): Promise<Question[]> {
    const params = new URLSearchParams();
    if (subjectId) params.append("subjectId", subjectId);
    if (search) params.append("search", search);
    return apiFetch<Question[]>(`/api/questions?${params.toString()}`);
  },

  async createQuestion(question: Omit<Question, "id">): Promise<Question> {
    return apiFetch<Question>("/api/questions", {
      method: "POST",
      body: JSON.stringify(question),
    });
  },

  async updateQuestion(id: number, question: Omit<Question, "id">): Promise<Question> {
    return apiFetch<Question>(`/api/questions/${id}`, {
      method: "PUT",
      body: JSON.stringify(question),
    });
  },

  async deleteQuestion(id: number): Promise<{ message: string }> {
    return apiFetch<{ message: string }>(`/api/questions/${id}`, {
      method: "DELETE",
    });
  },

  async bulkUploadQuestions(questions: any[]): Promise<BulkUploadResponse> {
    const response = await fetch("/api/questions/bulk", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(questions),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        message: data.error || "Failed to make bulk import.",
        successCount: 0,
        issues: data.issues || [],
      };
    }

    return {
      message: data.message,
      successCount: data.successCount,
    };
  },

  getBackupUrl(): string {
    return "/api/questions/export";
  },

  // Quiz Results & leaderboards
  async getResults(): Promise<QuizResult[]> {
    return apiFetch<QuizResult[]>("/api/results");
  },

  async submitResult(result: Omit<QuizResult, "id" | "testDate">): Promise<QuizResult> {
    return apiFetch<QuizResult>("/api/results", {
      method: "POST",
      body: JSON.stringify(result),
    });
  },

  async getLeaderboard(): Promise<any[]> {
    return apiFetch<any[]>("/api/leaderboard");
  },

  async getStudents(): Promise<Student[]> {
    return apiFetch<Student[]>("/api/students");
  },

  // Admin summary statistics
  async getDashboardStats(): Promise<DashboardStats> {
    return apiFetch<DashboardStats>("/api/dashboard-stats");
  },

  async verifyAdminPin(pin: string): Promise<{ success: boolean; token?: string }> {
    return apiFetch<{ success: boolean; token?: string }>("/api/admin/verify", {
      method: "POST",
      body: JSON.stringify({ pin }),
    });
  }
};
