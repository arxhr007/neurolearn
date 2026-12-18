import { useState } from 'react';
import Navbar from './Navbar';
import HistoryPanel from './HistoryPanel';

export default function AppShell({ title, children }) {
  const [historyOpen, setHistoryOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <Navbar onToggleHistory={() => setHistoryOpen(o => !o)} />
      <HistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} />
      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-5 pb-16 pt-8">
        <h1 className="text-[2rem] font-medium tracking-tight">{title}<span className="text-accent">.</span></h1>
        {children}
      </main>
    </div>
  );
}
