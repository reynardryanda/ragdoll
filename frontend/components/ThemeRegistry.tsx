'use client';

import * as React from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';

const muiCache = createCache({ key: 'mui', prepend: true });

const theme = createTheme({
  palette: {
    mode: 'dark',
    background: {
      default: '#0f172a',
      paper: '#111827'
    },
    primary: {
      main: '#38bdf8'
    },
    secondary: {
      main: '#a855f7'
    }
  },
  shape: {
    borderRadius: 12
  },
  typography: {
    fontFamily: "'Inter', 'Helvetica Neue', Arial, sans-serif"
  }
});

interface Props {
  children: React.ReactNode;
}

export function ThemeRegistry({ children }: Props) {
  return (
    <CacheProvider value={muiCache}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </CacheProvider>
  );
}
