import { useEffect, useRef } from 'react';
import { ReceiptIcon } from '../art/Icons';
import { MapShop } from '../art/Shops';
import { shop } from '../data';
import { go, isAt } from '../router';
import { itemCount, money, readableCount } from '../savings';
import { localDate, shortDate, useApp, type Earned } from '../store';

/** Group by purchase day, falling back to the first scan day. Keep the newest scan first within each day. */
function byDay(receipts: Earned[]) {
  const days = new Map<string, Earned[]>();
  for (const r of receipts) {
    const group = days.get(r.date);
    if (group) group.push(r);
    else days.set(r.date, [r]);
  }
  return [...days].sort(([a], [b]) => b.localeCompare(a));
}

function dayLabel(day: string, today: string, yesterday: string) {
  if (day === today) return 'Today';
  if (day === yesterday) return 'Yesterday';
  return day.startsWith(today.slice(0, 4)) ? shortDate(day) : `${shortDate(day)} ${day.slice(0, 4)}`;
}

function ReceiptRow({ receipt: { id, dateSource, shop: at, result } }: { receipt: Earned }) {
  const { name, colour } = shop(at);
  const count = [...result.items, ...result.rest].reduce((sum, item) => sum + (item.quantity ?? 1), 0);
  const items = itemCount(result.cut ? readableCount(result) : count);
  const paid = money(result.paid, result.foreign);
  const uploaded = dateSource === 'upload';
  return (
    <button type="button" data-receipt={id} aria-label={`${name}, ${items}, ${paid}${result.cut ? ', End cut off' : ''}${uploaded ? ', Upload date' : ''}`}
      onClick={() => isAt('profile/receipts') && go(`profile/receipts/${id}`)}>
      <MapShop colour={colour} />
      <span className="purchase-info">
        <span>{name}</span>
        <small className="purchase-meta">{items}{uploaded && <span className="date-badge">Upload date</span>}</small>
      </span>
      <strong>{result.cut && <small>End cut off</small>}{paid}</strong>
    </button>
  );
}

export function MyReceipts({ opened }: { opened?: string }) {
  const { receipts } = useApp();
  const list = useRef<HTMLDivElement>(null);
  const previous = useRef(opened);
  useEffect(() => {
    if (previous.current && !opened) {
      const row = list.current?.querySelector<HTMLElement>(`[data-receipt="${CSS.escape(previous.current)}"]`);
      row?.focus({ preventScroll: true });
      if (row && list.current) {
        const box = row.getBoundingClientRect();
        const view = list.current.getBoundingClientRect();
        if (box.bottom <= view.top || box.top >= view.bottom) row.scrollIntoView({ block: 'center' });
      }
    }
    previous.current = opened;
  }, [opened]);

  const now = new Date();
  const today = localDate(now);
  now.setDate(now.getDate() - 1);
  const yesterday = localDate(now);
  return (
    <section className="my-receipts" aria-labelledby="receipts-title">
      <h1 id="receipts-title">My receipts</h1>
      {receipts.length === 0 ? (
        <div className="no-receipts"><ReceiptIcon />No receipts yet</div>
      ) : (
        <div className="receipt-days" ref={list}>
          {byDay(receipts).map(([date, group]) => (
            <section key={date}>
              <h2><time dateTime={date}>{dayLabel(date, today, yesterday)}</time></h2>
              <div className="day-paper">
                {group.map(r => <ReceiptRow key={r.id} receipt={r} />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
