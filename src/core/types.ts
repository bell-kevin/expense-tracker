/** One expense. Money is whole cents, so sums never drift. */
export interface Expense {
  id: string;
  cents: number;
  /** The day it was spent, as YYYY-MM-DD in the person's own calendar. */
  date: string;
  what: string;
  /** When it was written down, in milliseconds. Orders expenses of the same day. */
  at: number;
}

export type Fields = Pick<Expense, 'cents' | 'date' | 'what'>;
