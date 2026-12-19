import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { useAccountAction, useSession } from "../auth/Auth";
import { FormError } from "../components/Feedback";
import Logo from "../components/Logo";

function Field({ name, label, placeholder, icon: Icon, autoComplete }) {
  const [visible, setVisible] = useState(false);
  const password = name === "password";
  const type = password && !visible ? "password" : name === "email" ? "email" : "text";

  return (
    <div className="relative flex items-center text-secondary focus-within:text-primary">
      <Icon size={19} aria-hidden="true" className="pointer-events-none absolute left-3.5" />
      <label htmlFor={name} className="sr-only">{label}</label>
      <input id={name} name={name} type={type} autoComplete={autoComplete}
        placeholder={placeholder} required
        className="h-12 w-full rounded-lg border border-divider bg-white px-11 text-sm text-dark placeholder:text-secondary focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none" />
      {password && (
        <button type="button" aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible(!visible)}
          className="absolute right-1 grid size-10 cursor-pointer place-items-center rounded-md text-secondary hover:text-dark">
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      )}
    </div>
  );
}

export default function AccountPage({ signup = false }) {
  const session = useSession();
  const { submit, pending, error } = useAccountAction(signup ? "signup" : "login");
  const label = signup ? "Create Account" : "Login";
  const message = error || session?.error?.[0];

  return (
    <div className={`flex min-h-dvh flex-col bg-linear-to-br ${signup ? "from-[#fdfbfb] to-[#ebedee]" : "from-[#fff9f9] via-white to-[#fdf3f4]"}`}>
      <title>{`${label} | TripNest`}</title>
      <header className="px-6 py-6 md:px-12">
        <Logo reloadDocument />
      </header>
      <main className="grid flex-1 place-items-center px-4 pt-4 pb-12">
        <div className={`w-full rounded-2xl bg-white p-6 sm:p-10 ${signup
          ? "max-w-[408px] shadow-[0_10px_40px_-10px_rgba(0,0,0,0.08)]"
          : "max-w-[440px] border border-divider shadow-[0_4px_24px_rgba(0,0,0,0.1)]"}`}>
          <h1 className="mb-2 text-center text-2xl font-bold">{signup ? "Join TripNest" : "Welcome back"}</h1>
          <p className="mb-7 text-center text-sm text-secondary">
            {signup ? "Create your account and start exploring" : "Log in to continue your journey"}
          </p>
          <form method="post" onSubmit={submit} className="space-y-4">
            <FormError>{message}</FormError>
            <Field name="username" label="Username" autoComplete="username" icon={UserRound}
              placeholder={signup ? "Choose a username" : "Enter your username"} />
            {signup && <Field name="email" label="Email" autoComplete="email" icon={Mail} placeholder="Enter your email" />}
            <Field name="password" label="Password" icon={LockKeyhole}
              autoComplete={signup ? "new-password" : "current-password"}
              placeholder={signup ? "Create a password" : "Enter your password"} />
            <button type="submit" disabled={pending}
              className="mt-2 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-wait disabled:opacity-70">
              {pending ? (signup ? "Creating account…" : "Logging in…") : label}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </form>
          <p className="mt-7 text-center text-sm text-secondary">
            {signup ? "Already have an account?" : "Don’t have an account?"}{" "}
            <a className="font-semibold text-primary underline-offset-4 hover:underline" href={signup ? "/login" : "/signup"}>
              {signup ? "Login" : "Sign Up"}
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
