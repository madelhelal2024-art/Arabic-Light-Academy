"use client";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { api } from "../../ui/api";
export default function Login() {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [show, setShow] = useState(false);
  return (
    <main className="login">
      <section>
        <a href="/" className="back">
          <ArrowLeft size={16} /> Back to home
        </a>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              let data = await api({
                action: "login",
                ...Object.fromEntries(new FormData(e.currentTarget)),
              });
              // Return to the store cart when sign-in started there; only
              // store paths on this site are accepted.
              const next = new URLSearchParams(location.search).get("next");
              location.assign(
                next && /^\/(ar\/)?bookstore(\/[a-z0-9-]*)*$/.test(next)
                  ? next
                  : "/lms/" +
                      data.role +
                      (data.role === "student" &&
                      location.search.includes("books")
                        ? "#Books"
                        : ""),
              );
            } catch (e: any) {
              setError(e.message);
              setBusy(false);
            }
          }}
        >
          <img width="86" src="/v18/logo.png" alt="Arabic Light Academy" />
          <h1>Welcome back!</h1>
          <p>Sign in to your Arabic Light Academy account.</p>
          <label>
            Email address
            <input
              name="email"
              required
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
            />
          </label>
          <label>
            Password
            <div className="secret">
              <input
                name="password"
                type={show ? "text" : "password"}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="icon"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          <a href="/forgot" className="forgot">
            Forgot password? · نسيت كلمة المرور؟
          </a>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
            <ArrowRight />
          </button>
          <small>
            <LockKeyhole size={15} /> Your dashboard opens automatically.
          </small>
        </form>
      </section>
      <aside>
        <div>
          <span>ARABIC LIGHT ACADEMY</span>
          <h2>
            Learn Arabic.
            <br />
            Read with confidence.
          </h2>
          <p lang="ar" dir="rtl">
            تعلَّم العربية، واقرأ بثقة.
          </p>
        </div>
      </aside>
    </main>
  );
}
