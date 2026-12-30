import { nearestFree, niceDate } from "../lib/format";
import { displayPhone } from "../lib/phone";

/** Said when our only hearse is not free that day */
export function DateTaken({ taken, date, days, today, last, phone, onPick, staff }: { staff?: boolean; taken: string[]; date: string; days: number; today: string; last: string; phone: string | null; onPick: (d: string) => void }) {
  const near = nearestFree(taken, date, days, today, last);
  return (
    <div role="status" className="pop rounded-md bg-rose-mist p-5">
      <p className="font-display text-xl leading-snug">{staff ? "The" : "We are sorry. Our"} hearse is already taken {days > 1 ? "during those days" : `on ${niceDate(date)}`}.</p>
      {near.length > 0 && <><p className="mt-3 text-soft">The nearest free dates{days > 1 ? ` for ${days} days` : ""}:</p>
        <div className="mt-2 flex flex-wrap gap-2">{near.map((d) => <button key={d} type="button" onClick={() => onPick(d)} className="btn-line">{niceDate(d)}</button>)}</div></>}
      {!staff && <p className="mt-4 text-soft">If the date can&apos;t move, {phone ? <>call us on <a className="link" href={`tel:${phone}`}>{displayPhone(phone)}</a></> : <a className="link" href="/contact">talk to us</a>}. We will do what we can to help.</p>}
    </div>
  );
}
