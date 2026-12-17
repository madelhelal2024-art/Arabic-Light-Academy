export async function api(p?: any) {
  const form = p instanceof FormData;
  const res = await fetch("/api/academy", {
    method: p ? "POST" : "GET",
    headers: {
      ...(!form ? { "content-type": "application/json" } : {}),
      "X-Academy": "1",
    },
    body: p ? (form ? p : JSON.stringify(p)) : undefined,
    cache: "no-store",
  });
  let json = await res.json();
  if (!res.ok) {
    if (res.status === 401 && p?.action !== "login") location.assign("/login");
    throw Error(json.error || "Please try again");
  }
  return json;
}

// The course architect: proposals only, nothing is saved.
export async function ai(p: any) {
  const res = await fetch("/api/ai", {
    method: "POST",
    headers: { "content-type": "application/json", "X-Academy": "1" },
    body: JSON.stringify(p),
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) location.assign("/login");
    throw Error(json.error || "Please try again");
  }
  return json;
}
