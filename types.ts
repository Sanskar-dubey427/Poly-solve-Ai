
export enum Language {
  ENGLISH = 'English',
  SPANISH = 'Spanish',
  FRENCH = 'French',
  GERMAN = 'German',
  CHINESE = 'Chinese',
  JAPANESE = 'Japanese',
  HINDI = 'Hindi',
  ARABIC = 'Arabic'
}

export enum ProblemType {
  MATH = 'Mathematics',
  SCIENCE = 'Science',
  CODING = 'Computer Science',
  HUMANITIES = 'Humanities',
  LOGIC = 'Logic & Puzzles'
}

export interface User {
  name: string;
  email?: string;
}

export interface SolutionStep {
  title: string;
  description: string;
}

export interface ProblemSolution {
  problem: string;
  language: Language;
  type: ProblemType;
  summary: string;
  steps: SolutionStep[];
  conclusion: string;
  visualizationData?: { name: string; value: number }[];
  visualizationDescription?: string;
}

export interface HistoryItem {
  id: string;
  solution: ProblemSolution;
  timestamp: number;
}
