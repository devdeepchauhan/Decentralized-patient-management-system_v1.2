import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeSwitcher() {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  return (
    <button
      onClick={() => {
        localStorage.setItem('theme', isDark ? 'light' : 'dark');
        setIsDark(!isDark);
      }}
      className="theme-toggle fixed right-3 sm:right-6 p-3 rounded-full bg-white dark:bg-slate-800 text-slate-800 dark:text-white shadow-lg border border-slate-200 dark:border-slate-700 z-40 print:hidden"
      aria-label="Toggle dark mode" aria-pressed={isDark}
    >
      {isDark ? <Sun className="size-5 text-yellow-400" /> : <Moon className="size-5 text-indigo-600" />}
    </button>
  );
}
