'use client';

import CloudDownloadIcon from '@mui/icons-material/CloudDownload';
import ReplayIcon from '@mui/icons-material/Replay';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HourglassBottomIcon from '@mui/icons-material/HourglassBottom';
import {
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Stack,
  Tooltip,
  Typography
} from '@mui/material';
import type { Dataset } from '../types';

interface Props {
  datasets: Dataset[];
  selectedDatasetId: string | null;
  onSelect: (id: string) => void;
  onIngestClick: () => void;
  onRetry: (dataset: Dataset) => void;
}

const statusMap: Record<Dataset['status'], { label: string; color: 'default' | 'success' | 'warning'; icon: JSX.Element }> = {
  pending: { label: 'Pending', color: 'default', icon: <HourglassBottomIcon fontSize="small" /> },
  in_progress: { label: 'Ingesting', color: 'warning', icon: <CloudDownloadIcon fontSize="small" /> },
  completed: { label: 'Ready', color: 'success', icon: <CheckCircleIcon fontSize="small" /> },
  failed: { label: 'Failed', color: 'warning', icon: <WarningAmberIcon fontSize="small" /> }
};

export function DatasetList({ datasets, selectedDatasetId, onSelect, onIngestClick, onRetry }: Props) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Datasets
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={onIngestClick} size="small">
          Ingest
        </Button>
      </Box>
      <Divider sx={{ mb: 1, borderColor: 'rgba(148, 163, 184, 0.2)' }} />
      <List sx={{ flexGrow: 1, overflowY: 'auto', pr: 1 }}>
        {datasets.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No datasets yet. Ingest a site to get started.
          </Typography>
        ) : (
          datasets.map((dataset) => {
            const status = statusMap[dataset.status];
            const disabled = dataset.status !== 'completed';
            return (
              <ListItem key={dataset.id} disablePadding secondaryAction={dataset.status === 'failed' ? (
                <Tooltip title="Retry ingestion">
                  <IconButton edge="end" onClick={() => onRetry(dataset)}>
                    <ReplayIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              ) : undefined}>
                <ListItemButton
                  disabled={disabled}
                  selected={dataset.id === selectedDatasetId}
                  onClick={() => onSelect(dataset.id)}
                  sx={{ borderRadius: 2, mb: 1 }}
                >
                  <ListItemText
                    primary={
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                          {dataset.name}
                        </Typography>
                        <Chip
                          icon={status.icon}
                          label={status.label}
                          size="small"
                          color={status.color}
                          variant={dataset.status === 'completed' ? 'filled' : 'outlined'}
                        />
                      </Stack>
                    }
                    secondary={
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {dataset.source_url}
                      </Typography>
                    }
                  />
                </ListItemButton>
              </ListItem>
            );
          })
        )}
      </List>
    </Box>
  );
}
