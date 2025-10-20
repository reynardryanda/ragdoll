export type DatasetStatus = 'pending' | 'in_progress' | 'completed' | 'failed';

export interface Dataset {
  id: string;
  name: string;
  source_url: string;
  max_depth: number;
  status: DatasetStatus;
  chunk_count?: number | null;
  last_error?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  dataset_id: string;
  title: string;
  created_at: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  citations?: Citation[] | null;
}

export interface Citation {
  source: string;
  score?: number | null;
  snippet: string;
}

export interface ChatResponse {
  conversation_id: string;
  conversation_title: string;
  answer: string;
  citations: Citation[];
  messages: Message[];
}
