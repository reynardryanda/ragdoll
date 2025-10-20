'use client';

import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import AddCommentIcon from '@mui/icons-material/AddComment';
import { Box, Button, List, ListItemButton, ListItemText, Typography } from '@mui/material';
import { formatDistanceToNow } from 'date-fns';
import type { Conversation } from '../types';

interface Props {
  conversations: Conversation[];
  selectedConversationId: string | null;
  onSelect: (conversationId: string | null) => void;
  onCreate: () => void;
}

export function ConversationList({ conversations, selectedConversationId, onSelect, onCreate }: Props) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Conversations
        </Typography>
        <Button variant="outlined" size="small" startIcon={<AddCommentIcon />} onClick={onCreate}>
          New chat
        </Button>
      </Box>
      <List sx={{ flexGrow: 1, overflowY: 'auto', pr: 1 }}>
        {conversations.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No conversations yet. Start by asking a question.
          </Typography>
        ) : (
          conversations.map((conversation) => (
            <ListItemButton
              key={conversation.id}
              selected={conversation.id === selectedConversationId}
              onClick={() => onSelect(conversation.id)}
              sx={{ borderRadius: 2, mb: 1 }}
            >
              <ListItemText
                primary={conversation.title || 'Untitled conversation'}
                secondary={formatDistanceToNow(new Date(conversation.created_at), { addSuffix: true })}
                primaryTypographyProps={{ fontWeight: 500 }}
                secondaryTypographyProps={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'text.secondary' }}
              />
            </ListItemButton>
          ))
        )}
      </List>
      <Box sx={{ color: 'text.disabled', fontSize: 12, display: 'flex', gap: 0.5, alignItems: 'center' }}>
        <ChatBubbleOutlineIcon fontSize="inherit" />
        <span>Select a dataset to view its conversations.</span>
      </Box>
    </Box>
  );
}
