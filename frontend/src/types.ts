export type Model = { id: string; name: string; family: string; description: string };
export type Run = {
  id: number; model_id: string; model_name: string; prompt: string; response: string;
  expected: string; required_terms: string[]; latency_ms: number; input_tokens: number;
  output_tokens: number; estimated_cost: number; exact_match: number | null;
  term_coverage: number | null; text_similarity: number | null;
  source: 'offline' | 'simulated'; status: string; created_at: string;
};
export type DailyPoint = { date: string; runs: number; latency: number; cost: number };
export type ModelPoint = { model_id: string; name: string; runs: number; avg_latency_ms: number; tokens: number; estimated_cost: number };
export type Overview = {
  total_runs: number; avg_latency_ms: number; total_tokens: number; estimated_cost: number;
  daily: DailyPoint[]; by_model: ModelPoint[]; recent: Run[]; simulated_runs: number;
};
export type Pricing = { model_id: string; model_name: string; input_per_million: number; output_per_million: number; is_demo_rate: boolean };
