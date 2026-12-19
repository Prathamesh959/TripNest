import { useId, useRef } from "react";
import { Trash2 } from "lucide-react";
import { FormError } from "../Feedback";
import useListingMutation from "../../hooks/useListingMutation";

export default function DeleteListing({ title, path, compact = false }) {
  const id = useId();
  const dialog = useRef(null);
  const { submit, pending, error } = useListingMutation("DELETE", path);
  return (
    <>
      <button type="button" aria-label="Delete listing" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}
        className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border text-primary-hover transition-colors hover:bg-red-50 ${compact ? "border-red-200 py-2" : "border-primary-hover px-4 py-3"}`}>
        <Trash2 size={17} aria-hidden="true" /> {compact ? "Delete" : "Delete listing"}
      </button>
      <dialog ref={dialog} aria-labelledby={id + "-heading"} aria-describedby={id + "-description"}
        onCancel={(event) => { if (pending) event.preventDefault(); }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-dark shadow-xl backdrop:bg-black/45">
        <h2 id={id + "-heading"} className="text-xl font-bold">Delete listing?</h2>
        <p id={id + "-description"} className="my-4 text-base font-normal wrap-anywhere">
          Are you sure you want to delete <strong>“{title}”</strong>? This permanently removes the listing, reviews and booking history. Listings with active or upcoming stays cannot be deleted.
        </p>
        <FormError>{error}</FormError>
        <form method="post" onSubmit={submit} className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" disabled={pending} onClick={() => dialog.current.close()}
            className="cursor-pointer rounded-lg border border-divider px-5 py-3 hover:bg-footer">Cancel</button>
          <button type="submit" disabled={pending}
            className="cursor-pointer rounded-lg bg-primary-hover px-5 py-3 text-white hover:bg-red-800 disabled:cursor-wait disabled:opacity-70">
            {pending ? "Deleting…" : "Delete listing"}
          </button>
        </form>
      </dialog>
    </>
  );
}
