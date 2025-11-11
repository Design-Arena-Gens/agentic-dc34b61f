import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Veo 3.1 8K Cinematic Generator',
  description: 'Generate ultra-realistic 8K cinematic videos with Google Veo 3.1',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-neutral-950 text-neutral-100 antialiased">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <header className="flex items-center justify-between pb-6 border-b border-white/10">
            <h1 className="text-xl font-semibold tracking-tight">
              <span className="text-brand-400">Veo</span> 3.1 ? 8K Cinematic
            </h1>
            <nav className="text-sm text-neutral-400">
              <a className="hover:text-neutral-200 transition" href="/">Generator</a>
            </nav>
          </header>

          <main className="py-6">{children}</main>

          <footer className="pt-8 mt-8 border-t border-white/10 text-xs text-neutral-500">
            Built for high-fidelity video generation.
          </footer>
        </div>
      </body>
    </html>
  );
}
