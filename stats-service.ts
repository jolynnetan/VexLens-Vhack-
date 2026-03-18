
/**
 * @fileOverview Utility service for tracking and retrieving application usage statistics.
 */

export type StatType = 'scans' | 'uploads' | 'translations' | 'voiceUsage';

export interface VoxLensStats {
  scans: number;
  uploads: number;
  translations: number;
  voiceUsage: number;
  history: { [date: string]: number };
}

const DEFAULT_STATS: VoxLensStats = {
  scans: 0,
  uploads: 0,
  translations: 0,
  voiceUsage: 0,
  history: {}
};

export const incrementStat = (type: StatType) => {
  if (typeof window === 'undefined') return;
  
  const raw = localStorage.getItem('voxlens_usage_stats');
  const stats: VoxLensStats = raw ? JSON.parse(raw) : { ...DEFAULT_STATS };
  
  // Increment specific counter
  stats[type] = (stats[type] || 0) + 1;
  
  // Increment daily history
  const today = new Date().toISOString().split('T')[0];
  stats.history[today] = (stats.history[today] || 0) + 1;
  
  localStorage.setItem('voxlens_usage_stats', JSON.stringify(stats));
};

export const getStats = (): VoxLensStats => {
  if (typeof window === 'undefined') return DEFAULT_STATS;
  const raw = localStorage.getItem('voxlens_usage_stats');
  return raw ? JSON.parse(raw) : DEFAULT_STATS;
};

export const getHistoryData = () => {
  const stats = getStats();
  const days = [];
  const today = new Date();
  
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    days.push({
      name: label,
      count: stats.history[dateStr] || 0
    });
  }
  
  return days;
};
