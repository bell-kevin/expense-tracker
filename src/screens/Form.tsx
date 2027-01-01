import { type FormEvent, type KeyboardEvent, useLayoutEffect, useRef, useState } from 'react';
import { LONGEST, tidy } from '../core/backup.ts';
import { dayOf, isDay } from '../core/days.ts';
import { readMoney, typed } from '../core/money.ts';
import type { Expense, Fields } from '../core/types.ts';
import { add, putBack, remove, update } from '../store/expenses.ts';
import { close } from '../ui/route.ts';
import { showToast } from '../ui/toast.ts';
import { pointOut } from '../ui/view.ts';

type Wrong = Partial<Record<keyof Fields, string>>;

/** Writes down a new expense, or changes the one it is given. */
export function Form({ expense }: { expense?: Expense }) {
  const [amount, setAmount] = useState(expense ? typed(expense.cents) : '');
  const [what, setWhat] = useState(expense?.what ?? '');
  const [date, setDate] = useState(() => expense?.date ?? dayOf(new Date()));
  const [wrong, setWrong] = useState<Wrong>({});
  const fields = { cents: useRef<HTMLInputElement>(null), what: useRef<HTMLInputElement>(null), date: useRef<HTMLInputElement>(null) };
  const title = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    // A new expense starts with its amount. A change may be to anything, so the
    // keyboard stays away until a field is tapped.
    (expense ? title : fields.cents).current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = (event: FormEvent) => {
    event.preventDefault();
    const cents = readMoney(amount);
    const words = tidy(what);
    const found: Wrong = {};
    if (!cents) found.cents = 'Type an amount, like 12.50.';
    if (!words) found.what = 'Say what it was for.';
    if (!isDay(date)) found.date = 'Pick the day.';
    setWrong(found);
    if (!cents || !words || found.date) {
      fields[(['cents', 'what', 'date'] as const).find((f) => found[f])!].current?.focus();
      return;
    }
    const now: Fields = { cents, what: words, date };
    if (expense) {
      if (cents !== expense.cents || words !== expense.what || date !== expense.date) update(expense.id, now);
      pointOut({ id: expense.id, date });
    } else pointOut(add(now));
    close();
  };

  const erase = () => {
    if (!expense) return;
    const { what } = expense;
    showToast(`Deleted ${what.length > 40 ? `${what.slice(0, 38).trim()}…` : what}`, () => putBack(expense));
    // The screen closes by itself once its expense is gone.
    remove(expense.id);
  };

  /** Enter in the amount goes on to the next empty field, as a phone's Next key should. */
  const onward = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || what.trim()) return;
    event.preventDefault();
    fields.what.current?.focus();
  };

  const field = (name: keyof Fields) => ({
    ref: fields[name],
    id: name,
    'aria-invalid': Boolean(wrong[name]),
    ...(wrong[name] ? { 'aria-describedby': `${name}-wrong` } : {}),
  });
  const note = (name: keyof Fields) =>
    wrong[name] && (
      <p className="wrong" id={`${name}-wrong`}>
        {wrong[name]}
      </p>
    );

  return (
    <>
      <header className="top">
        <h1 ref={title} tabIndex={-1}>
          {expense ? 'Change an expense' : 'Add an expense'}
        </h1>
        <button className="link" onClick={close}>
          Cancel
        </button>
      </header>
      <main className="single">
        <form className="paper" onSubmit={save} noValidate>
          <div className="field">
            <label htmlFor="cents">Amount</label>
            <div className="amount">
              <span aria-hidden="true">$</span>
              <input {...field('cents')} name="amount" type="text" inputMode="decimal" enterKeyHint="next" autoComplete="off" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} onKeyDown={onward} />
            </div>
            {note('cents')}
          </div>
          <div className="field">
            <label htmlFor="what">What was it for?</label>
            <input {...field('what')} name="what" type="text" enterKeyHint="done" autoCapitalize="sentences" maxLength={LONGEST} placeholder="Groceries" value={what} onChange={(e) => setWhat(e.target.value)} />
            {note('what')}
          </div>
          <div className="field">
            <label htmlFor="date">Day</label>
            <input {...field('date')} name="date" type="date" min="1970-01-01" max="2099-12-31" value={date} onChange={(e) => setDate(e.target.value)} />
            {note('date')}
          </div>
          <button className="main-button" type="submit">
            {expense ? 'Save changes' : 'Add it'}
          </button>
          {expense && (
            <button className="delete" type="button" onClick={erase}>
              Delete this expense
            </button>
          )}
        </form>
      </main>
    </>
  );
}
