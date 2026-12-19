"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { api } from "../../ui/api";
export default function Login() {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [show, setShow] = useState(false),
    [ar, setAr] = useState(false);
  // Same language as the website page the visitor came from.
  useEffect(() => {
    try {
      setAr(localStorage.getItem("ala-site-lang") === "ar");
    } catch {}
  }, []);
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  return (
    <main className="login" dir={ar ? "rtl" : "ltr"} lang={ar ? "ar" : "en"}>
      <section>
        <a href={ar ? "/ar" : "/"} className="back">
          <ArrowLeft size={16} /> {t("Back to home", "العودة إلى الموقع")}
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
                next && /^\/(ar\/)?(bookstore|library)(\/[a-z0-9-]*)*$/.test(next)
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
          <h1>{t("Welcome back!", "مرحبًا بعودتك!")}</h1>
          <p>
            {t(
              "Sign in to your Arabic Light Academy account.",
              "سجّل الدخول إلى حسابك في أكاديمية نور العربية.",
            )}
          </p>
          <label>
            {t("Email address", "البريد الإلكتروني")}
            <input
              name="email"
              required
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
            />
          </label>
          <label>
            {t("Password", "كلمة المرور")}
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
                aria-label={
                  show
                    ? t("Hide password", "إخفاء كلمة المرور")
                    : t("Show password", "إظهار كلمة المرور")
                }
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          <a href="/forgot" className="forgot">
            {t("Forgot password?", "نسيت كلمة المرور؟")}
          </a>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy
              ? t("Signing in…", "جارٍ الدخول…")
              : t("Sign in", "تسجيل الدخول")}
            <ArrowRight />
          </button>
          <small>
            <LockKeyhole size={15} />{" "}
            {t(
              "Your dashboard opens automatically.",
              "تفتح لوحتك تلقائيًا بعد الدخول.",
            )}
          </small>
          <p className="signup-link">
            {t("No account yet?", "ليس لديك حساب؟")}{" "}
            <a href={ar ? "/ar/signup" : "/signup"}>
              {t("Create one", "أنشئ حسابًا")}
            </a>
          </p>
        </form>
      </section>
      <aside>
        <div>
          <span>ARABIC LIGHT ACADEMY</span>
          <h2 dir="ltr">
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
