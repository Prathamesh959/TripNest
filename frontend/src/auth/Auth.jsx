import { useEffect, useState } from "react";
import { Outlet, useLoaderData, useOutletContext } from "react-router";
import { requestJson } from "../services/api";

export function AuthProvider() {
  const session = useLoaderData();

  useEffect(() => {
    // A page restored from browser history can predate login or logout.
    function refresh(event) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener("pageshow", refresh);
    return () => window.removeEventListener("pageshow", refresh);
  }, []);

  return <Outlet context={session} />;
}

export function useSession() {
  return useOutletContext();
}

export function useAccountAction(action) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  function submit(event) {
    event.preventDefault();
    return run(Object.fromEntries(new FormData(event.currentTarget)));
  }

  async function run(values) {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const result = await requestJson(`/api/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      window.location.replace(result.redirectUrl);
      return;
    } catch (err) {
      setError(err.message);
    }
    setPending(false);
  }

  return { submit, run, pending, error };
}
