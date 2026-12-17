import type { Model, Overview, Pricing, Run } from './types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const detail = typeof payload?.detail === 'string' ? payload.detail : `Request failed (${response.status})`;
    throw new Error(detail);
  }
  return response.json() as Promise<T>;
}
export const api = {
  health: () => request<{ status: string; provider: string }>('/api/health'),
  models: () => request<Model[]>('/api/models'),
  overview: () => request<Overview>('/api/overview'),
  runs: (q = '', modelId = '') => request<Run[]>(`/api/runs?q=${encodeURIComponent(q)}&model_id=${encodeURIComponent(modelId)}`),
  run: (id: number) => request<Run>(`/api/runs/${id}`),
  createRun: (data: { model_id: string; prompt: string; expected: string; required_terms: string[] }) => request<Run>('/api/runs', { method: 'POST', body: JSON.stringify(data) }),
  compare: (ids: number[]) => request<Run[]>('/api/compare', { method: 'POST', body: JSON.stringify(ids) }),
  pricing: () => request<Pricing[]>('/api/pricing'),
  updatePricing: (data: Pick<Pricing, 'model_id' | 'input_per_million' | 'output_per_million'>) => request<Pricing>('/api/pricing', { method: 'PUT', body: JSON.stringify(data) }),
};

export const exports = {
  csv: '/api/export/csv',
  json: '/api/export/json',
};
