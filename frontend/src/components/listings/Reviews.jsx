import { useState } from "react";
import { Star } from "lucide-react";
import { useRevalidator } from "react-router";
import { requestJson } from "../../services/api";
import { FormError, Notice, Notifications } from "../Feedback";

const scores = [1, 2, 3, 4, 5];

function ReviewForm({ save, pending, error }) {
  const [rating, setRating] = useState(0);
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const comment = new FormData(form).get("review[comment]").trim();
    if (await save("create", { rating, comment })) {
      form.reset();
      setRating(0);
    }
  }
  return (
    <form method="post" onSubmit={submit} className="mt-10 rounded-xl border border-divider bg-gray-50 p-6">
      <h3 className="mb-4 text-lg font-bold">Leave a review</h3>
      <fieldset disabled={Boolean(pending)} className="mb-4 flex">
        <legend className="text-sm font-medium">Rating</legend>
        {scores.map((score) => (
          <label key={score} className="cursor-pointer py-2 pr-2">
            <input className="peer sr-only" type="radio" name="review[rating]" value={score}
              aria-label={score === 1 ? "1 star" : `${score} stars`} required
              checked={rating === score} onChange={() => setRating(score)} />
            <Star aria-hidden="true" className={`peer-focus-visible:outline-2 ${score <= rating ? "fill-primary text-primary" : "text-gray-400"}`} />
          </label>
        ))}
      </fieldset>
      <label className="block text-sm font-medium">
        Your review
        <textarea required disabled={Boolean(pending)} name="review[comment]" placeholder="How was your stay?" rows={3}
          className="mt-2 block w-full rounded-lg border border-gray-300 bg-white p-3 font-normal" />
      </label>
      <FormError>{error}</FormError>
      <button type="submit" disabled={Boolean(pending)} className="mt-4 cursor-pointer rounded-lg bg-primary px-6 py-3 font-semibold text-white hover:opacity-90 disabled:opacity-60">
        {pending === "create" ? "Submitting…" : "Submit review"}
      </button>
    </form>
  );
}

export default function Reviews({ reviews, summary, user, listingPath }) {
  const { revalidate } = useRevalidator();
  const [pending, setPending] = useState(null);
  const [failure, setFailure] = useState(null);
  const [success, setSuccess] = useState("");

  async function save(action, review) {
    if (pending) return false;
    setPending(action);
    setFailure(null);
    setSuccess("");
    const path = `/api${listingPath}/reviews`;
    try {
      const result = review
        ? await requestJson(path, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ review }),
          })
        : await requestJson(`${path}/${action}`, { method: "DELETE" });
      await revalidate();
      setSuccess(result.message);
      return true;
    } catch (err) {
      setFailure({ action, message: err.message, login: err.status === 401 });
      return false;
    } finally {
      setPending(null);
    }
  }

  const error = failure && (
    <>{failure.message} {failure.login && <a className="underline" href="/login">Login</a>}</>
  );
  return (
    <section id="reviews" className="scroll-mt-20 py-12">
      {success && <Notifications><Notice message={success} /></Notifications>}
      <h2 className="mb-8 flex items-center gap-2 text-2xl font-bold">
        <Star aria-hidden="true" fill="currentColor" />{summary}
      </h2>
      <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
        {reviews.map(({ _id, author, rating, comment, createdAt }) => (
          <article key={_id} className="min-w-0">
            <div className="mb-3 flex items-center gap-4">
              <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-primary/10 font-bold uppercase">
                {author?.username?.[0] || "?"}
              </span>
              <div>
                <h3 className="font-semibold wrap-anywhere">{author?.username || "Former user"}</h3>
                {createdAt && <time className="text-sm text-secondary" dateTime={createdAt}>
                  {new Date(createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                </time>}
              </div>
            </div>
            <div role="img" aria-label={`${rating} out of 5 stars`} className="mb-2 flex">
              {scores.map((n) => <Star key={n} size={15} fill="currentColor" className={n <= rating ? "text-dark" : "text-divider"} />)}
            </div>
            <p className="wrap-anywhere whitespace-pre-line">{comment}</p>
            {user && user._id === author?._id && (
              <>
                <button type="button" onClick={() => save(_id)} disabled={Boolean(pending)}
                  className="mt-3 cursor-pointer text-sm font-semibold underline disabled:opacity-60">
                  {pending === _id ? "Deleting…" : "Delete review"}
                </button>
                {failure?.action === _id && <FormError>{error}</FormError>}
              </>
            )}
          </article>
        ))}
      </div>
      {user && <ReviewForm save={save} pending={pending} error={failure?.action === "create" && error} />}
    </section>
  );
}
