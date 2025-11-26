export interface Subtask {
  id: string;
  text: string;
  completed: boolean;
}

export interface Todo {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
  subtasks: Subtask[];
  isExpanding?: boolean; // For UI loading state
}

export enum FilterType {
  ALL = 'ALL',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED'
}

export interface Stats {
  total: number;
  completed: number;
  pending: number;
  percentage: number;
}