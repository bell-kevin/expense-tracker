import { useLayoutEffect, useRef, useState } from 'react';
import { missing, readBackup, writeBackup } from '../core/backup.ts';
import { dayOf } from '../core/days.ts';
import { addAll, noteBackup, removeAll, useExpenses } from '../store/expenses.ts';
import { close } from '../ui/route.ts';
import { showToast } from '../ui/toast.ts';

const n = (count: number) => `${count} ${count === 1 ? 'expense' : 'expenses'}`;

const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const isDuck = () => /\b(?:DuckDuckGo|Ddg)\//i.test(navigator.userAgent);

/** Larger than thirty years of ten expenses a day. */
const MOST_BYTES = 10_000_000;

export function BackupScreen() {
  const { expenses, backedUpAt } = useExpenses();
  const [result, setResult] = useState<{ good: boolean; text: string } | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus();
  }, []);

  const save = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([writeBackup(expenses)], { type: 'text/csv' }));
    a.download = `expenses-${dayOf(new Date())}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    noteBackup();
    setResult({ good: true, text: `${n(expenses.length)} went to your downloads as ${a.download}. Keep a copy somewhere else too, like an email to yourself.` });
  };

  const open = async (file: File | undefined) => {
    if (!file) return;
    const backup = file.size > MOST_BYTES ? null : readBackup(await file.text().catch(() => ''));
    if (!backup) {
      setResult({ good: false, text: 'That file isn’t a backup from here. It should be a table with the columns Date, Description and Amount. Nothing was changed.' });
      return;
    }
    const rows = missing(expenses, backup.rows);
    const same = backup.rows.length - rows.length;
    const { unread } = backup;
    const text = [
      rows.length ? `${n(rows.length)} added.` : 'Nothing new to add.',
      same ? `${same === 1 ? 'One was' : `${same} were`} here already.` : '',
      unread.length ? `${unread.length === 1 ? 'One line' : `${unread.length} lines`} couldn’t be read: ${unread.slice(0, 5).join(', ')}${unread.length > 5 ? ' and more' : ''}.` : '',
    ];
    setResult({ good: !unread.length, text: text.filter(Boolean).join(' ') });
    if (!rows.length) return;
    const ids = addAll(rows);
    showToast(`${n(rows.length)} added`, () => {
      removeAll(ids);
      setResult(null);
    });
  };

  return (
    <>
      <header className="top">
        <h1 ref={title} tabIndex={-1}>
          Backup
        </h1>
        <button className="link" onClick={close}>
          Back
        </button>
      </header>
      <main className="single">
        <div className="paper words">
          <p>
            {expenses.length ? `Your ${n(expenses.length)} ${expenses.length === 1 ? 'is' : 'are'}` : 'Your expenses are'} only in this browser, on this device. Clearing the browser’s data erases them, and nobody else has a copy.
          </p>
          {isDuck() && <p>In DuckDuckGo, the Fire button may erase them too.</p>}
          {isApple() && !isInstalled() && <p>Safari can erase them if you don’t open this site for a week or so. To keep them longer, tap Share, then Add to Home Screen, and use it from there.</p>}

          <div role="status" aria-live="polite">
            {result && <p className={`note${result.good ? '' : ' alarm'}`}>{result.text}</p>}
          </div>

          <h2>Save a backup</h2>
          <p>One file with every expense. It opens in any spreadsheet.{backedUpAt ? ` The last one was ${new Date(backedUpAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}.` : ''}</p>
          <button className="main-button" disabled={!expenses.length} onClick={save}>
            Save a backup
          </button>

          <h2>Bring one back</h2>
          <p>Adds what’s in the file to what’s here. An expense that’s here already isn’t added twice.</p>
          <label className="other-button">
            <input type="file" accept=".csv,text/csv,text/plain" onChange={(e) => (void open(e.target.files?.[0]), (e.target.value = ''))} />
            Choose a file
          </label>
        </div>
        <p className="small">
          Free and open source, with no account, no ads and no tracking. <a href={`https://github.com/${__REPO__}`}>See the code</a>
        </p>
      </main>
    </>
  );
}
