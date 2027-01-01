import { useLayoutEffect } from 'react';
import { dayName, sinceName } from '../core/days.ts';
import { byDay, byMonth, isRecent, sum } from '../core/lists.ts';
import { money } from '../core/money.ts';
import type { Expense } from '../core/types.ts';
import { useExpenses } from '../store/expenses.ts';
import { clearFresh, setShow, type Show, useToday, useView } from '../ui/view.ts';
import { go, placeInList } from '../ui/route.ts';
import { Total } from '../ui/Total.tsx';

function Row({ e, day, fresh }: { e: Expense; day?: string; fresh: boolean }) {
  return (
    <li>
      <button className={`row${fresh ? ' fresh' : ''}`} onClick={() => go(`change/${e.id}`)} onAnimationEnd={clearFresh}>
        <span className="line">
          <span className="what">{e.what}</span>
          <span className="dots" aria-hidden="true" />
        </span>
        <span className="cost">{money(e.cents)}</span>
        {day && <span className="day">{day}</span>}
      </button>
    </li>
  );
}

export function Home() {
  const { expenses, changes, backedUpAt } = useExpenses();
  const { show, fresh } = useView();
  const today = useToday();
  useLayoutEffect(() => {
    window.scrollTo(0, placeInList());
    document.querySelector('.fresh')?.scrollIntoView({ block: 'nearest' });
  }, []);

  const shown = show === 'all' ? expenses : expenses.filter((e) => isRecent(e.date, today));
  const groups = show === 'all' ? byMonth(shown) : byDay(shown, today);
  const first = groups.at(-1)?.rows.at(-1);
  const tab = (name: Show, label: string) => (
    <button aria-pressed={show === name} onClick={() => setShow(name)}>
      {label}
    </button>
  );

  return (
    <>
      <header className="top">
        <h1>Expense Tracker</h1>
        <button className="link" onClick={() => go('backup')}>
          Backup
        </button>
      </header>
      <main className="home">
        <div className="till">
          <div className="tabs" role="group" aria-label="Which expenses to show">
            {tab('recent', 'Last 7 days')}
            {tab('all', 'All')}
          </div>
          <p className="of">{show === 'all' ? (first ? `Spent since ${sinceName(first.date, today)}` : 'Spent in all') : 'Spent in the last 7 days'}</p>
          <Total cents={sum(shown)} />
          <button className="main-button" onClick={() => go('add')}>
            Add an expense
          </button>
        </div>
        <div className="paper list">
          {groups.map((g) => (
            <section key={g.key}>
              <h2>
                <span>{g.title}</span>
                {/* A day with one expense has its sum right below. */}
                {(show === 'all' || g.rows.length > 1) && <span className="cost">{money(g.cents)}</span>}
              </h2>
              <ul>
                {g.rows.map((e) => (
                  <Row key={e.id} e={e} fresh={fresh === e.id} {...(show === 'all' ? { day: dayName(e.date, today) } : {})} />
                ))}
              </ul>
            </section>
          ))}
          {!groups.length && (
            <p className="empty">
              {expenses.length ? 'Nothing in the last 7 days. Older expenses are under All.' : 'Nothing here yet. What did you last spend money on?'}
            </p>
          )}
        </div>
        <p className="small">
          {expenses.length && changes ? (
            <>
              Your expenses are only in this browser.{' '}
              {backedUpAt ? `${changes === 1 ? 'One change isn’t' : `${changes} changes aren’t`} in your last backup.` : 'Clearing its data erases them.'}{' '}
              <button className="link" onClick={() => go('backup')}>
                Save a backup
              </button>
            </>
          ) : (
            'Your expenses stay in this browser. Nothing you type is sent anywhere.'
          )}
        </p>
      </main>
    </>
  );
}
