'use client';

import SendIcon from '@mui/icons-material/Send';
import { Box, Button, TextField } from '@mui/material';
import { useState, type KeyboardEvent } from 'react';

interface Props {
  disabled?: boolean;
  onSend: (message: string) => Promise<void>;
}

export function ChatInput({ disabled, onSend }: Props) {
  const [value, setValue] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!value.trim() || disabled) {
      return;
    }
    setSending(true);
    try {
      await onSend(value.trim());
      setValue('');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  return (
    <Box component="form" onSubmit={(event) => event.preventDefault()} sx={{ display: 'flex', gap: 1 }}>
      <TextField
        multiline
        minRows={2}
        maxRows={5}
        placeholder="Ask a question about your dataset..."
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled || sending}
        fullWidth
      />
      <Button
        variant="contained"
        endIcon={<SendIcon />}
        onClick={() => void handleSend()}
        disabled={disabled || sending || !value.trim()}
        sx={{ alignSelf: 'flex-end', height: 'fit-content' }}
      >
        Send
      </Button>
    </Box>
  );
}
