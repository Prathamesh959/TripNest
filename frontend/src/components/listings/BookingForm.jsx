import { useEffect, useRef, useState } from "react";
import { useSession } from "../../auth/Auth";
import { requestJson } from "../../services/api";
import { FormError } from "../Feedback";

const money = amount => "₹" + amount.toLocaleString("en-IN");
const button = "w-full cursor-pointer rounded-lg bg-primary py-3.5 font-bold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50";

export default function BookingForm({ path, title }) {
  const session = useSession();
  const today = new Date().toISOString().slice(0, 10);
  const draftKey = "booking:" + path;
  const [stay, setStay] = useState(() => {
    const draft = sessionStorage.getItem(draftKey);
    return draft ? JSON.parse(draft) : { checkIn: "", checkOut: "", guests: "1" };
  });
  const { checkIn, checkOut, guests } = stay;
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [retry, setRetry] = useState(0);
  const dialog = useRef(null);
  const valid = checkIn >= today && checkOut > checkIn && Number.isSafeInteger(+guests) && +guests > 0;

  useEffect(() => {
    sessionStorage.removeItem(draftKey);
    if (!valid) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const result = await requestJson("/api" + path + "/availability?" + new URLSearchParams(stay), {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setQuote(result);
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message);
      }
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [path, draftKey, valid, stay, retry]);

  function change(event) {
    const { name, value } = event.target;
    const next = { ...stay, [name]: value };
    if (name === "checkIn" && value >= checkOut) next.checkOut = "";
    setStay(next);
    setError("");
    setQuote(null);
  }

  async function login() {
    sessionStorage.setItem(draftKey, JSON.stringify(stay));
    try {
      await requestJson("/api/session?action=book&returnTo=" + encodeURIComponent(path));
      window.location.reload();
    } catch (err) {
      if (err.status === 401) window.location.assign("/login");
      else { setError(err.message); setPending(false); }
    }
  }

  async function reserve() {
    setPending(true);
    try {
      await requestJson("/api" + path + "/bookings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...stay, total: quote.total }),
      });
      dialog.current.close();
      setConfirmed(true);
    } catch (err) {
      dialog.current.close();
      if (err.status === 401) return login();
      setQuote(null);
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  if (confirmed) return (
    <div role="status" className="mt-5 space-y-3 rounded-xl bg-emerald-50 p-4">
      <h3 className="font-bold text-emerald-900">Booking confirmed</h3>
      <p className="text-sm">{checkIn} to {checkOut} · {money(quote.total)}</p>
      <a href="/profile#bookings" className="inline-block font-semibold underline">View my bookings</a>
    </div>
  );

  return (
    <form className="mt-5 space-y-4" onSubmit={event => {
      event.preventDefault();
      if (!valid || !quote?.available || pending) return;
      if (session?.user) dialog.current.showModal();
      else { setPending(true); login(); }
    }}>
      <div className="grid grid-cols-2 rounded-xl border border-secondary text-sm">
        {["checkIn", "checkOut"].map(name => (
          <label key={name} className="min-w-0 p-2.5 first:border-r first:border-secondary">
            <span className="mb-1 block text-[10px] font-bold tracking-wider uppercase">{name === "checkIn" ? "Check-in" : "Checkout"}</span>
            <input type="date" required name={name} value={stay[name]} onChange={change}
              min={name === "checkOut" && checkIn ? new Date(Date.parse(checkIn) + 86400000).toISOString().slice(0, 10) : today}
              max="9999-12-31" className="block w-full min-w-0 text-xs sm:text-sm" />
          </label>
        ))}
        <label className="col-span-2 flex items-center justify-between border-t border-secondary p-3">
          <span className="text-[10px] font-bold tracking-wider uppercase">Guests</span>
          <input name="guests" type="number" min="1" required value={guests} onChange={change} className="w-20 text-right" />
        </label>
      </div>
      <div aria-live="polite" className="text-sm">
        {valid && !quote && !error && <p>Checking availability…</p>}
        {quote && !quote.available && <p className="text-primary-hover">These dates are unavailable. Choose another stay.</p>}
        {quote?.available && <>
          <div className="flex justify-between gap-2 pb-4">
            <span>{money(quote.nightlyPrice)} × {quote.nights} {quote.nights === 1 ? "night" : "nights"}</span>
            <span>{money(quote.total)}</span>
          </div>
          <div className="flex justify-between gap-2 border-t border-divider pt-4 text-base font-bold">
            <span>Total</span><span>{money(quote.total)}</span>
          </div>
        </>}
      </div>
      {error && <FormError>{error} <button type="button" className="underline" onClick={() => {
        setError(""); setRetry(count => count + 1);
      }}>Check again</button></FormError>}
      <button type="submit" disabled={!quote?.available || pending} className={button}>{session?.user ? "Reserve" : "Log in to reserve"}</button>
      <p className="text-center text-sm text-secondary">No payment is collected on TripNest.</p>
      <dialog ref={dialog} aria-labelledby="confirm-stay" onCancel={e => { if (pending) e.preventDefault(); }}
        className="m-auto w-[calc(100%-2rem)] max-w-md space-y-4 rounded-2xl p-6 text-dark shadow-xl backdrop:bg-black/45">
        <h2 id="confirm-stay" className="text-xl font-bold">Confirm your stay</h2>
        <p className="font-semibold">{title}</p>
        <p>{checkIn} to {checkOut} · {guests} {+guests === 1 ? "guest" : "guests"}</p>
        {quote && <p className="font-bold">Total {money(quote.total)}</p>}
        <p className="text-sm text-secondary">You can cancel before the check-in date (UTC).</p>
        <button type="button" disabled={pending} onClick={reserve} className={button}>{pending ? "Reserving…" : "Confirm booking"}</button>
        <button type="button" disabled={pending} onClick={() => dialog.current.close()} className="w-full cursor-pointer font-semibold underline">Go back</button>
      </dialog>
    </form>
  );
}
