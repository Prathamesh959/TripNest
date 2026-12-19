import { useState } from "react";

import { requestJson } from "../services/api";

export default function useListingMutation(method, path) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const body = method === "DELETE" ? undefined : new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const result = await requestJson("/api" + path, { method, body });
      window.location.replace(result.redirectUrl);
      return;
    } catch (err) {
      if (err.status === 401) {
        // Revisit the protected form to preserve its return address.
        window.location.replace(method === "DELETE" ? "/login" : window.location.pathname);
        return;
      }
      setError(err.message);
    }
    setPending(false);
  }

  return { pending, error, submit };
}
