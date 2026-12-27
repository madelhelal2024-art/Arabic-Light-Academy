"use client";
import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
// "Install the app", shown only when this device can (public/install.js).
export default function Install({ lang, className = "" }: { lang: "ar" | "en"; className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const read = () => setOn(!!window.alaInstall?.state());
    read();
    addEventListener("ala-install", read);
    return () => removeEventListener("ala-install", read);
  }, []);
  if (!on) return null;
  return (
    <button type="button" className={("install-btn " + className).trim()} onClick={() => window.alaInstall?.run(lang)}>
      <Smartphone /> {lang === "ar" ? "ثبّت التطبيق" : "Install the app"}
    </button>
  );
}
