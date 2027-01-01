import { useEffect } from 'react';
import { BackupScreen } from './screens/BackupScreen.tsx';
import { Form } from './screens/Form.tsx';
import { Home } from './screens/Home.tsx';
import { useExpenses } from './store/expenses.ts';
import { close, useRoute } from './ui/route.ts';
import { hideToast, useToast } from './ui/toast.ts';

const TROUBLE = {
  blocked: 'This browser doesn’t let the site keep anything, so your expenses will be gone when you close it. A private window does that, and so does blocking cookies.',
  full: 'That wasn’t kept, because this browser’s storage is full. Save a backup before you close the site.',
};

export function App() {
  const route = useRoute();
  const { expenses, trouble } = useExpenses();
  const toast = useToast();
  const expense = route.screen === 'change' ? expenses.find((e) => e.id === route.id) : undefined;
  // A bookmark of an expense that is gone, or one just deleted in another tab.
  const lost = route.screen === 'change' && !expense;
  useEffect(() => {
    if (lost) close();
  }, [lost]);

  return (
    <>
      {trouble && (
        <p className="trouble" role="alert">
          {TROUBLE[trouble]}
        </p>
      )}
      {route.screen === 'add' ? <Form key="add" /> : expense ? <Form key={expense.id} expense={expense} /> : route.screen === 'backup' ? <BackupScreen /> : <Home />}
      <div className="toasts" role="status">
        {toast && (
          <p className="toast">
            <span>{toast.text}</span>
            {toast.undo && (
              <button
                onClick={() => {
                  toast.undo?.();
                  hideToast();
                }}
              >
                Undo
              </button>
            )}
          </p>
        )}
      </div>
    </>
  );
}
