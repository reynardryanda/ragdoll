import type { ChatResponse, Conversation, Dataset, Message } from '../types';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000/api';

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Request failed');
  }
  return response.json() as Promise<T>;
}

export async function fetchDatasets(): Promise<Dataset[]> {
  const res = await fetch(`${API_BASE}/datasets`, { cache: 'no-store' });
  return handleResponse<Dataset[]>(res);
}

export async function createDataset(payload: { name: string; source_url: string; max_depth: number }): Promise<Dataset> {
  const res = await fetch(`${API_BASE}/datasets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return handleResponse<Dataset>(res);
}

export async function retryDataset(id: string): Promise<Dataset> {
  const res = await fetch(`${API_BASE}/datasets/${id}/retry`, { method: 'POST' });
  return handleResponse<Dataset>(res);
}

export async function fetchConversations(datasetId: string): Promise<Conversation[]> {
  const params = new URLSearchParams({ dataset_id: datasetId });
  const res = await fetch(`${API_BASE}/conversations?${params.toString()}`, { cache: 'no-store' });
  return handleResponse<Conversation[]>(res);
}

export async function sendChat(payload: {
  dataset_id?: string;
  conversation_id?: string;
  message: string;
}): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return handleResponse<ChatResponse>(res);
}

export async function fetchConversationMessages(conversationId: string): Promise<Message[]> {
  const res = await fetch(`${API_BASE}/conversations/${conversationId}/messages`, { cache: 'no-store' });
  return handleResponse<Message[]>(res);
}
