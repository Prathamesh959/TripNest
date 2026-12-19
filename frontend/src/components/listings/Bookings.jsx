import { useState } from "react";
import { useRevalidator } from "react-router";
import ListingPhoto from "./ListingPhoto";
import { FormError } from "../Feedback";
import { requestJson } from "../../services/api";

const date = value => new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "UTC" });

function Booking({ booking }) {
  const { listing, checkIn, checkOut, total, guests, cancelled } = booking;
  const path = "/listings/" + listing._id;
  const today = new Date().toISOString().slice(0, 10);
  const status = cancelled ? "Cancelled" : checkOut <= today ? "Completed" : checkIn <= today ? "In progress" : "Confirmed";
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const { revalidate } = useRevalidator();

  async function cancel() {
    setPending(true);
    setError("");
    try {
      await requestJson("/api" + path + "/bookings/" + booking._id, { method: "DELETE" });
      await revalidate();
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
      setConfirming(false);
    }
  }

  return (
    <article className="flex flex-col gap-5 rounded-xl border border-divider p-4 lg:flex-row">
      <a href={path} className="group grid h-40 shrink-0 place-items-center overflow-hidden rounded-lg bg-footer lg:w-48">
        <ListingPhoto listing={listing} />
      </a>
      <div className="min-w-0 flex-1 space-y-2 text-sm">
        <span role="status" className={cancelled ? "font-semibold text-secondary" : "font-semibold text-emerald-800"}>{status}</span>
        <h2 className="text-lg font-bold"><a href={path} className="hover:underline">{listing.title}</a></h2>
        {booking.hosting && <p>Booked by {booking.guestName || "a guest"}</p>}
        <p>{date(checkIn)} – {date(checkOut)}</p>
        <p>{guests} {guests === 1 ? "guest" : "guests"} · <strong>₹{total.toLocaleString("en-IN")} total</strong></p>
        <FormError>{error}</FormError>
        {!booking.hosting && status === "Confirmed" && (confirming ? (
          <div className="space-y-3 rounded-lg bg-footer p-3">
            <p>Cancel this stay and release the dates?</p>
            <div className="flex flex-wrap gap-4 font-semibold">
              <button disabled={pending} onClick={() => setConfirming(false)} className="cursor-pointer underline">Keep booking</button>
              <button disabled={pending} onClick={cancel} className="cursor-pointer rounded-lg bg-primary-hover px-4 py-2 text-white">{pending ? "Cancelling…" : "Confirm cancellation"}</button>
            </div>
          </div>
        ) : <button onClick={() => setConfirming(true)} className="cursor-pointer py-2 font-semibold text-primary-hover underline">Cancel booking</button>)}
      </div>
    </article>
  );
}

export default function Bookings({ bookings }) {
  const trips = bookings.filter(booking => !booking.hosting);
  const hosted = bookings.filter(booking => booking.hosting);
  if (!bookings.length) return <p>You haven’t booked any stays yet. <a href="/listings" className="font-semibold underline">Explore stays</a></p>;
  return (
    <div className="grid gap-5">
      {trips.length > 0 && hosted.length > 0 && <h2 className="text-xl font-bold">Your stays</h2>}
      {trips.map(booking => <Booking key={booking._id} booking={booking} />)}
      {hosted.length > 0 && <h2 className="text-xl font-bold">Reservations at your places</h2>}
      {hosted.map(booking => <Booking key={booking._id} booking={booking} />)}
    </div>
  );
}
