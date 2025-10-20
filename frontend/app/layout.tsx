import type { Metadata } from 'next';
import './globals.css';
import { ThemeRegistry } from '../components/ThemeRegistry';

export const metadata: Metadata = {
  title: 'RAG Documentation Assistant',
  description: 'Ingest technical documentation and chat with it using a RAG pipeline.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ThemeRegistry>{children}</ThemeRegistry>
      </body>
    </html>
  );
}
