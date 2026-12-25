
import './globals.css';
import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { StoreProvider } from '@/lib/store';
import { AppShell } from '@/components/layout/app-shell';

export const metadata: Metadata = {
  title: 'FINPILOT AI | Personal Finance Management',
  description:
    'FINPILOT AI — An intelligent personal finance platform to manage transactions, budgets, savings, analytics and financial decisions.',
  applicationName: 'FINPILOT AI',
  keywords: [
    'FINPILOT AI',
    'Personal Finance',
    'Financial Management',
    'Budget Tracking',
    'Expense Analytics',
    'AI Financial Assistant',
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-[#111114] text-[#E4E4E9] antialiased">
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>

        <Toaster
          richColors
          position="top-right"
          theme="dark"
          closeButton
          toastOptions={{
            className: 'border border-[#303038] bg-[#202026] text-[#E4E4E9]',
          }}
        />
      </body>
    </html>
  );
}
