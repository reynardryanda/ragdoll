'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { Alert, Box, Divider, Paper, Snackbar, Stack, Typography } from '@mui/material';
import { DatasetList } from '../components/DatasetList';
import { IngestionDialog } from '../components/IngestionDialog';
import { ConversationList } from '../components/ConversationList';
import { ChatWindow } from '../components/ChatWindow';
import {
  createDataset,
  fetchConversationMessages,
  fetchConversations,
  fetchDatasets,
  retryDataset,
  sendChat
} from '../lib/api';
import type { Conversation, Dataset, Message } from '../types';

const datasetsFetcher = async () => fetchDatasets();

export default function Page() {
  const { data: datasets = [], mutate: mutateDatasets } = useSWR<Dataset[]>('datasets', datasetsFetcher, {
    refreshInterval: 5000
  });

  const [ingestionOpen, setIngestionOpen] = useState(false);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);
  const [chatLoading, setChatLoading] = useState(false);

  const selectedDataset = useMemo(
    () => datasets.find((dataset) => dataset.id === selectedDatasetId) ?? null,
    [datasets, selectedDatasetId]
  );

  useEffect(() => {
    if (!selectedDatasetId) {
      return;
    }
    const current = datasets.find((dataset) => dataset.id === selectedDatasetId);
    if (current && current.status !== 'completed') {
      setSelectedDatasetId(null);
    }
  }, [datasets, selectedDatasetId]);

  const loadConversations = useCallback(
    async (datasetId: string) => {
      try {
        const result = await fetchConversations(datasetId);
        setConversations(result);
      } catch (error) {
        setSnackbar({ message: (error as Error).message, severity: 'error' });
      }
    },
    []
  );

  const loadMessages = useCallback(async (conversationId: string) => {
    try {
      const result = await fetchConversationMessages(conversationId);
      setMessages(result);
    } catch (error) {
      setSnackbar({ message: (error as Error).message, severity: 'error' });
    }
  }, []);

  useEffect(() => {
    if (selectedDatasetId) {
      void loadConversations(selectedDatasetId);
    } else {
      setConversations([]);
    }
    setSelectedConversationId(null);
    setMessages([]);
  }, [selectedDatasetId, loadConversations]);

  useEffect(() => {
    if (selectedConversationId) {
      void loadMessages(selectedConversationId);
    } else {
      setMessages([]);
    }
  }, [selectedConversationId, loadMessages]);

  const handleCreateDataset = async (values: { name: string; source_url: string; max_depth: number }) => {
    try {
      await createDataset(values);
      setSnackbar({ message: 'Ingestion started. Status will update shortly.', severity: 'success' });
      await mutateDatasets();
    } catch (error) {
      setSnackbar({ message: (error as Error).message, severity: 'error' });
      throw error;
    }
  };

  const handleRetryDataset = async (dataset: Dataset) => {
    try {
      await retryDataset(dataset.id);
      setSnackbar({ message: `Retrying ingestion for ${dataset.name}.`, severity: 'success' });
      await mutateDatasets();
    } catch (error) {
      setSnackbar({ message: (error as Error).message, severity: 'error' });
    }
  };

  const handleSendChat = async (content: string) => {
    if (!selectedDatasetId) {
      setSnackbar({ message: 'Select a dataset before chatting.', severity: 'error' });
      return;
    }
    setChatLoading(true);
    try {
      const response = await sendChat({
        dataset_id: selectedConversationId ? undefined : selectedDatasetId,
        conversation_id: selectedConversationId ?? undefined,
        message: content
      });
      setSelectedConversationId(response.conversation_id);
      setMessages(response.messages);
      setSnackbar({ message: 'Answer ready.', severity: 'success' });
      await mutateDatasets();
      if (selectedDatasetId) {
        await loadConversations(selectedDatasetId);
      }
    } catch (error) {
      setSnackbar({ message: (error as Error).message, severity: 'error' });
    } finally {
      setChatLoading(false);
    }
  };

  const readyDatasets = datasets.filter((dataset) => dataset.status === 'completed');

  return (
    <Box sx={{ height: '100vh', p: 3 }}>
      <Paper
        elevation={0}
        sx={{
          height: '100%',
          display: 'flex',
          gap: 3,
          p: 3,
          background: 'rgba(30, 41, 59, 0.85)',
          borderRadius: 4,
          border: '1px solid rgba(148, 163, 184, 0.2)'
        }}
      >
        <Box sx={{ width: 320, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Paper elevation={0} sx={{ p: 2, borderRadius: 3, background: 'rgba(15, 23, 42, 0.6)' }}>
            <DatasetList
              datasets={datasets}
              selectedDatasetId={selectedDatasetId}
              onSelect={setSelectedDatasetId}
              onIngestClick={() => setIngestionOpen(true)}
              onRetry={handleRetryDataset}
            />
          </Paper>
          <Paper elevation={0} sx={{ p: 2, borderRadius: 3, background: 'rgba(15, 23, 42, 0.6)', flexGrow: 1 }}>
            <ConversationList
              conversations={conversations}
              selectedConversationId={selectedConversationId}
              onSelect={setSelectedConversationId}
              onCreate={() => setSelectedConversationId(null)}
            />
          </Paper>
        </Box>
        <Divider orientation="vertical" flexItem sx={{ borderColor: 'rgba(148, 163, 184, 0.2)' }} />
        <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                RAG Doc Assistant
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {selectedDataset
                  ? `Chatting with ${selectedDataset.name}.`
                  : readyDatasets.length === 0
                    ? 'Ingest documentation to start chatting.'
                    : 'Pick a dataset from the left to begin.'}
              </Typography>
            </Box>
          </Stack>
          <ChatWindow
            messages={messages}
            onSend={handleSendChat}
            disabled={!selectedDatasetId}
            loading={chatLoading}
            contextName={selectedDataset?.name}
          />
        </Box>
      </Paper>

      <IngestionDialog
        open={ingestionOpen}
        onClose={() => setIngestionOpen(false)}
        onSubmit={handleCreateDataset}
      />

      <Snackbar
        open={Boolean(snackbar)}
        autoHideDuration={4000}
        onClose={() => setSnackbar(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        {snackbar ? <Alert severity={snackbar.severity}>{snackbar.message}</Alert> : null}
      </Snackbar>
    </Box>
  );
}
