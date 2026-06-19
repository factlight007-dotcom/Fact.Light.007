export interface HistoryEvent {
  id: string;
  turn: number;
  year: number;
  description: string;
  type: 'founding' | 'discovery' | 'war' | 'collapse' | 'colonization' | 'milestone';
}
