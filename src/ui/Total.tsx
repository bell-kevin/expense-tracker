import { useLayoutEffect, useRef } from 'react';
import { money } from '../core/money.ts';

/** The total, as large as it can be without running off the side, whatever the phone's text size. */
export function Total({ cents }: { cents: number }) {
  const box = useRef<HTMLParagraphElement>(null);
  const words = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const fit = () => {
      if (!box.current || !words.current) return;
      box.current.style.setProperty('--fit', '1');
      const room = box.current.clientWidth / words.current.getBoundingClientRect().width;
      if (room < 1) box.current.style.setProperty('--fit', String(Math.floor(room * 97) / 100));
    };
    fit();
    void document.fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [cents]);
  return (
    <p className="total" ref={box}>
      <span ref={words}>{money(cents)}</span>
    </p>
  );
}
