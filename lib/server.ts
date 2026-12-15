import { createClient } from "@supabase/supabase-js";
import { get, put } from "@vercel/blob";
import { cookies } from "next/headers";
import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import {
  check,
  Failure,
  choice,
  mail,
  str,
  type User,
  type State,
  type Role,
} from "./domain";
const env = process.env;
export const hosted = !!env.SUPABASE_URL;
export const local = env.ACADEMY_LOCAL === "1" && !env.VERCEL;
export const preview = !hosted && (local || env.VERCEL_ENV === "preview");
const privateKey = () => {
  let key = env.ACADEMY_SESSION_SECRET;
  check(key && key.length > 40, "Server configuration required", 503);
  return key;
};
const db = (jwt?: string) =>
  createClient(
    env.SUPABASE_URL!,
    jwt ? env.SUPABASE_PUBLISHABLE_KEY! : env.SUPABASE_SECRET_KEY!,
    {
      auth: { autoRefreshToken: false, persistSession: false },
      global: jwt ? { headers: { Authorization: "Bearer " + jwt } } : {},
    },
  );
const path = "academy/state-v1.json";
const localPath = ".test-state.json";
type Snapshot = { state: State; tag?: string };
function demo(): State {
  check(preview, "Database configuration required", 503);
  return {
    version: 0,
    rows: [],
    users: (["admin", "teacher", "student"] as Role[]).map((role, i) => ({
      id: "00000000-0000-4000-8000-00000000000" + (i + 1),
      role,
      name: ["Platform Admin", "Demo Teacher", "Demo Learner"][i],
      email: role + "@academy.test",
      enabled: true,
      epoch: 1,
    })),
  };
}
export async function load(): Promise<Snapshot> {
  if (hosted) {
    const { data, error } = await db().rpc("academy_snapshot");
    check(data && !error, "Database unavailable", 503);
    return { state: data };
  }
  check(preview, "Supabase is not configured", 503);
  if (local) {
    try {
      return { state: JSON.parse(await readFile(localPath, "utf8")) };
    } catch (e: any) {
      if (e.code !== "ENOENT") throw e;
      return { state: demo() };
    }
  }
  const f = await get(path, { access: "private", useCache: false });
  if (!f) return { state: demo() };
  check(f.statusCode === 200, "Preview storage error", 503);
  return { state: await new Response(f.stream).json(), tag: f.blob.etag };
}
export async function save({ state, tag }: Snapshot) {
  if (hosted) {
    const { data, error } = await db().rpc("academy_commit", {
      payload: state,
    });
    check(data && !error, "Concurrent change. Reload and retry.", 409);
    state.version++;
    return;
  }
  check(preview);
  state.version++;
  if (local) {
    await writeFile(localPath, JSON.stringify(state), { mode: 0o600 });
    return;
  }
  try {
    await put(path, JSON.stringify(state), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: !!tag,
      ifMatch: tag,
      cacheControlMaxAge: 60,
    });
  } catch (e: any) {
    if (/Precondition|AlreadyExists|Conflict/.test(e.name + e.message))
      throw new Failure("A newer edit exists. Reload and retry.", 409);
    throw e;
  }
}
function sign(value: string) {
  return createHmac("sha256", privateKey()).update(value).digest("base64url");
}
function same(a: string, b: string) {
  return timingSafeEqual(Buffer.from(sign(a)), Buffer.from(sign(b)));
}
const cookieName = "ala_session";
export async function identify(state: State) {
  const raw = (await cookies()).get(cookieName)?.value;
  if (!raw) return;
  const [v, mac] = raw.split(".");
  if (!mac || !same(sign(v), mac)) return;
  const t = JSON.parse(Buffer.from(v, "base64url").toString());
  if (t.until < Date.now() || t.hosted !== hosted) return;
  const u = state.users.find(
    (x) => x.id === t.id && x.enabled && x.epoch === t.epoch,
  );
  if (u && hosted) {
    let { data, error } = await db(t.jwt).auth.getUser(t.jwt);
    if (error || data.user?.id !== u.id) return;
  }
  return u;
}
const attempts = new Map<string, { n: number; at: number }>();
export function limit(key: string, count: number) {
  let now = Date.now(),
    a = attempts.get(key);
  if (!a || now > a.at) a = { n: 0, at: now + 60000 };
  if (attempts.size > 4000)
    for (let [k, o] of attempts) if (o.at < now) attempts.delete(k);
  check(++a.n <= count, "Too many requests, try later", 429);
  attempts.set(key, a);
}
export async function login(s: State, p: any) {
  const email = mail(p.email),
    pass = str(p.password, 128, true);
  limit("user:" + email, 10);
  let u = s.users.find((x) => x.email === email && x.enabled);
  let jwt = "",
    until = Date.now() + 8 * 3600000;
  if (hosted) {
    const { data, error } = await createClient(
      env.SUPABASE_URL!,
      env.SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    ).auth.signInWithPassword({ email, password: pass });
    check(
      !error && data.session && u && u.id === data.user?.id,
      "Invalid credentials or inactive account",
      401,
    );
    jwt = data.session.access_token;
    until = data.session.expires_at! * 1000;
  } else {
    check(preview);
    let valid = false;
    if (u?.hash) {
      const [salt, key] = u.hash.split(":");
      valid = same(scryptSync(pass, salt, 64).toString("hex"), key);
    } else if (u?.email === u?.role + "@academy.test") {
      const expected = env["PREVIEW_" + u!.role.toUpperCase()];
      valid = !!expected && same(pass, expected);
    }
    check(u && valid, "Invalid credentials or inactive account", 401);
  }
  const data = Buffer.from(
    JSON.stringify({ id: u.id, epoch: u.epoch, until, jwt, hosted }),
  ).toString("base64url");
  (await cookies()).set(cookieName, data + "." + sign(data), {
    httpOnly: true,
    secure: !local,
    sameSite: "lax",
    path: "/",
    expires: new Date(until),
  });
  return u.role;
}
export async function logout() {
  (await cookies()).delete(cookieName);
}
export async function createUser(s: State, p: any) {
  const role = choice(p.role, ["teacher", "student", "admin"]) as Role,
    name = str(p.name, 90, true),
    email = mail(p.email),
    password = str(p.password, 128, true);
  check(password.length >= 12, "At least 12 characters required", 400);
  check(
    !s.users.find((x) => x.email === email),
    "Email already registered",
    409,
  );
  let id: string, hash: string | undefined;
  if (hosted) {
    const { data, error } = await db().auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    check(!error && data.user, "Could not create account", 409);
    id = data.user.id;
  } else {
    check(preview);
    id = crypto.randomUUID();
    let salt = randomBytes(18).toString("hex");
    hash = salt + ":" + scryptSync(password, salt, 64).toString("hex");
  }
  s.users.push({ id, name, email, role, enabled: true, hash, epoch: 1 });
}
export async function storeFile(id: string, bytes: Buffer, mime: string) {
  if (hosted) {
    const { error } = await db()
      .storage.from("academy")
      .upload(id, bytes, { contentType: mime });
    check(!error, "Upload failed", 503);
  } else if (local) await writeFile(".test-state-" + id, bytes);
  else {
    check(preview);
    await put("academy/files/" + id, bytes, {
      access: "private",
      addRandomSuffix: false,
      contentType: mime,
    });
  }
}
export async function fetchFile(id: string) {
  if (hosted) {
    let { data } = await db().storage.from("academy").download(id);
    check(data, "File unavailable", 404);
    return data;
  }
  if (local) return new Uint8Array(await readFile(".test-state-" + id));
  check(preview);
  let f = await get("academy/files/" + id, { access: "private" });
  check(f && f.statusCode === 200, "File unavailable", 404);
  return f.stream;
}
export function errorResponse(e: unknown) {
  if (!(e instanceof Failure))
    console.error(
      "Academy request error",
      e instanceof Error ? e.name : "internal",
    );
  return Response.json(
    {
      error:
        e instanceof Failure
          ? e.message
          : "Service unavailable. Please try again.",
    },
    { status: e instanceof Failure ? e.status : 503 },
  );
}
