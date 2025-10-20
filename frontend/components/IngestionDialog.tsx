'use client';

import { useEffect, useState, type ChangeEvent } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField
} from '@mui/material';

interface FormValues {
  name: string;
  source_url: string;
  max_depth: number;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: FormValues) => Promise<void>;
}

const defaultValues: FormValues = {
  name: '',
  source_url: '',
  max_depth: 2
};

export function IngestionDialog({ open, onClose, onSubmit }: Props) {
  const [values, setValues] = useState<FormValues>(defaultValues);
  const [errors, setErrors] = useState<{ name?: string; source_url?: string; max_depth?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(defaultValues);
      setErrors({});
      setSubmitting(false);
    }
  }, [open]);

  const handleChange = (key: keyof FormValues) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = key === 'max_depth' ? Number(event.target.value) : event.target.value;
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const validate = () => {
    const nextErrors: typeof errors = {};
    if (!values.name.trim()) {
      nextErrors.name = 'Dataset name is required.';
    }
    if (!values.source_url.trim()) {
      nextErrors.source_url = 'Source URL is required.';
    }
    if (Number.isNaN(values.max_depth) || values.max_depth < 1 || values.max_depth > 10) {
      nextErrors.max_depth = 'Depth must be between 1 and 10.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) {
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(values);
      onClose();
    } catch (error) {
      setSubmitting(false);
      setErrors((prev) => ({ ...prev, name: (error as Error).message }));
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Ingest documentation</DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
          <TextField
            label="Dataset name"
            value={values.name}
            onChange={handleChange('name')}
            error={Boolean(errors.name)}
            helperText={errors.name}
            autoFocus
          />
          <TextField
            label="Root URL"
            value={values.source_url}
            onChange={handleChange('source_url')}
            error={Boolean(errors.source_url)}
            helperText={errors.source_url}
            placeholder="https://example.com/docs"
          />
          <TextField
            label="Max crawl depth"
            type="number"
            value={values.max_depth}
            onChange={handleChange('max_depth')}
            error={Boolean(errors.max_depth)}
            helperText={errors.max_depth ?? 'How deep the crawler explores linked pages.'}
            inputProps={{ min: 1, max: 10 }}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} variant="contained" disabled={submitting}>
          {submitting ? 'Submitting...' : 'Start ingestion'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
