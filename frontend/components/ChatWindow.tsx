'use client';

import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PersonIcon from '@mui/icons-material/Person';
import { Alert, Box, Chip, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import type { Message } from '../types';
import { ChatInput } from './ChatInput';

interface Props {
  messages: Message[];
  onSend: (message: string) => Promise<void>;
  disabled?: boolean;
  loading?: boolean;
  contextName?: string;
}

export function ChatWindow({ messages, onSend, disabled, loading, contextName }: Props) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 2 }}>
      <Paper
        elevation={0}
        sx={{
          flexGrow: 1,
          overflowY: 'auto',
          p: 3,
          background: 'rgba(15, 23, 42, 0.6)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: 3
        }}
      >
        {messages.length === 0 ? (
          <Stack spacing={2} alignItems="center" justifyContent="center" sx={{ height: '100%' }}>
            <AutoAwesomeIcon sx={{ fontSize: 40, color: 'primary.light' }} />
            <Typography variant="h6" sx={{ textAlign: 'center', maxWidth: 360 }}>
              Ask a question to start a new conversation{contextName ? ` about ${contextName}` : ''}.
            </Typography>
            <Alert severity="info" icon={<InfoOutlinedIcon fontSize="small" />}>
              Ingestion runs asynchronously. Only completed datasets can be queried.
            </Alert>
          </Stack>
        ) : (
          <Stack spacing={2}>
            {messages.map((message) => {
              const isUser = message.role === 'user';
              return (
                <Box key={message.id} sx={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
                  <Paper
                    elevation={0}
                    sx={{
                      maxWidth: '75%',
                      p: 2,
                      backgroundColor: isUser ? 'primary.main' : 'rgba(17, 24, 39, 0.9)',
                      color: isUser ? 'black' : 'inherit',
                      borderRadius: 3,
                      borderTopRightRadius: isUser ? 0 : 12,
                      borderTopLeftRadius: isUser ? 12 : 0
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                      {isUser ? <PersonIcon fontSize="small" /> : <AutoAwesomeIcon fontSize="small" />} 
                      <Typography variant="caption" color="text.secondary">
                        {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Typography>
                    </Stack>
                    <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                      {message.content}
                    </Typography>
                    {!isUser && message.citations && message.citations.length > 0 && (
                      <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap', gap: 1 }}>
                        {message.citations.map((citation, index) => {
                          const label = citation.source || `Source ${index + 1}`;
                          const href = citation.source && citation.source.startsWith('http') ? citation.source : undefined;
                          return (
                          <Chip
                            key={`${message.id}-${index}`}
                            variant="outlined"
                            label={label}
                            component="a"
                            clickable
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                          />
                          );
                        })}
                      </Stack>
                    )}
                  </Paper>
                </Box>
              );
            })}
          </Stack>
        )}
      </Paper>
      {loading && (
        <Stack direction="row" spacing={1} alignItems="center" color="text.secondary">
          <CircularProgress size={18} />
          <Typography variant="caption">Thinking...</Typography>
        </Stack>
      )}
      <ChatInput disabled={disabled || loading} onSend={onSend} />
    </Box>
  );
}
