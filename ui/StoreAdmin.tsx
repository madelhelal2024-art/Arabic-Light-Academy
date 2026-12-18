"use client";
import { useState } from "react";
import {
  BookOpen,
  Plus,
  Pencil,
  ArrowRight,
  Ticket,
  ExternalLink,
  X,
} from "lucide-react";
import { tx } from "./i18n";
import { api } from "./api";
import { currencies, type Row } from "../lib/domain";
import { ageGroups, couponUses, priceOf } from "../lib/store";

const money = (n: number, c = "USD") =>
  (n % 1 ? n.toFixed(2) : String(n)) + " " + c;
const localDate = (v?: string) => {
  if (!v) return "";
  const d = new Date(v);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
async function upload(file: File) {
  const form = new FormData();
  form.append("file", file);
  return (await api(form)).fileId as string;
}

// The kind of a book on the shelf: PDF, interactive (HTML book or link),
// or a package of several books.
const bookType = (b: Row) =>
  b.format === "pack" ? "Package" : b.format === "pdf" ? "PDF" : "Interactive";
export function BooksAdmin({
  rows,
  busy,
  send,
  start = false,
}: {
  rows: Row[];
  busy: boolean;
  send: (p: any) => Promise<boolean>;
  // Open the form for a new book straight away.
  start?: boolean;
}) {
  const [editing, edit] = useState<Row | null | undefined>(
    start ? null : undefined,
  );
  const [type, setType] = useState("");
  const all = rows.filter((r) => r.kind === "book");
  const books = all.filter((b) => !type || bookType(b) === type);
  const sold = (id: string) =>
    rows.filter(
      (r) =>
        r.kind === "order" &&
        r.status === "Approved" &&
        (r.ref === id || r.items?.includes(id)),
    ).length;
  if (editing !== undefined)
    return (
      <BookEditor
        book={editing}
        rows={rows}
        busy={busy}
        send={send}
        done={() => edit(undefined)}
      />
    );
  return (
    <div className="stack store-admin">
      <div className="panel row between">
        <div>
          <h2>
            <BookOpen /> {tx("Library · Books")}
          </h2>
          <small>
            {tx(
              "PDF and interactive books, sold in the website library and read in each learner's library.",
            )}
          </small>
        </div>
        <div className="row">
          <a
            className="button"
            href="/library"
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink /> {tx("Open the library")}
          </a>
          <button type="button" className="primary" onClick={() => edit(null)}>
            <Plus /> {tx("Add a book")}
          </button>
        </div>
      </div>
      <div className="row type-chips" role="group" aria-label={tx("Book type")}>
        {["", "PDF", "Interactive", "Package"].map((t) => (
          <button
            key={t}
            type="button"
            className={type === t ? "chip on" : "chip"}
            aria-pressed={type === t}
            onClick={() => setType(t)}
          >
            {tx(t || "All")} ·{" "}
            {t ? all.filter((b) => bookType(b) === t).length : all.length}
          </button>
        ))}
      </div>
      {books.length ? (
        <div className="course-grid">
          {books.map((b) => (
            <article className="course-card" key={b.id}>
              <div className="cover">
                {b.cover ? (
                  <img src={"/api/files/" + b.cover} alt="" loading="lazy" />
                ) : (
                  <BookOpen />
                )}
                <span className={"tag " + b.status}>{tx(b.status)}</span>
                <span className="tag">{tx(bookType(b))}</span>
                <span className="price">
                  {b.amount ? money(priceOf(b), b.currency) : tx("Free")}
                </span>
              </div>
              <div className="stack body">
                <small className="category">
                  {[b.bookSeries, b.part, b.ageGroup, b.level]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
                <h3 dir="auto">{b.title}</h3>
                <div className="meta">
                  <span>
                    {sold(b.id)} {tx("sold")}
                  </span>
                  <span>
                    {b.format === "pack"
                      ? tx("Series package") + " · " + (b.items?.length || 0)
                      : b.format === "html"
                        ? "HTML"
                        : b.format === "pdf"
                          ? "PDF"
                          : tx("Link")}
                  </span>
                  <span>
                    {(b.previews || []).length} {tx("preview pages")}
                  </span>
                </div>
                <div className="row actions">
                  <a
                    className="button"
                    href={"/bookstore/" + b.id}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {tx("View")}
                  </a>
                  <button
                    type="button"
                    className="primary"
                    onClick={() => edit(b)}
                  >
                    <Pencil /> {tx("Edit")}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel empty">
          <BookOpen />
          <p>{tx("No books yet. Add the first book.")}</p>
        </div>
      )}
    </div>
  );
}

function BookEditor({
  book: b,
  rows,
  busy,
  send,
  done,
}: {
  book: Row | null;
  rows: Row[];
  busy: boolean;
  send: (p: any) => Promise<boolean>;
  done: () => void;
}) {
  const [f, set] = useState({
    title: b?.title || "",
    body: b?.body || "",
    bookSeries: b?.bookSeries || "",
    part: b?.part || "",
    ageGroup: b?.ageGroup || "",
    level: b?.level || "",
    cover: b?.cover || "",
    previews: b?.previews || ([] as string[]),
    file: b?.file || "",
    url: b?.url || "",
    amount: b?.amount ? String(b.amount) : "",
    currency: b?.currency || "USD",
    salePrice: b?.salePrice != null ? String(b.salePrice) : "",
    saleStart: localDate(b?.saleStart),
    saleEnd: localDate(b?.saleEnd),
    mode: b?.mode || "Purchase",
    status: b?.status || "Published",
    bundle: b?.bundle || "",
    position: b?.position != null ? String(b.position) : "",
    video: b?.video || "",
    pack: b?.format === "pack" ? b.items || [] : ([] as string[]),
  });
  const [kind, setKind] = useState(b?.format === "pack" ? "pack" : "book");
  const books = rows.filter(
    (r) => r.kind === "book" && r.format !== "pack" && r.id !== b?.id,
  );
  const [loading, load] = useState("");
  const [problem, fail] = useState("");
  const put = (patch: Partial<typeof f>) => set({ ...f, ...patch });
  const courses = rows.filter((r) => r.kind === "course");
  const pick = async (
    tag: string,
    file: File | undefined,
    done: (id: string) => void,
  ) => {
    if (!file) return;
    load(tag);
    fail("");
    try {
      done(await upload(file));
    } catch (e: any) {
      fail(tx(e.message));
    } finally {
      load("");
    }
  };
  return (
    <form
      className="panel stack store-admin"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await send({
          action: "saveBook",
          id: b?.id,
          updated: b?.updated,
          ...f,
          pack: kind === "pack" ? f.pack : undefined,
          file: kind === "pack" ? "" : f.file,
          url: kind === "pack" ? "" : f.url,
          salePrice: f.amount ? f.salePrice : "",
          saleStart:
            f.salePrice && f.saleStart
              ? new Date(f.saleStart).toISOString()
              : "",
          saleEnd:
            f.salePrice && f.saleEnd ? new Date(f.saleEnd).toISOString() : "",
        });
        if (ok) done();
      }}
    >
      <div className="row between">
        <h2>{b ? tx("Edit book") : tx("Add a book")}</h2>
        <button type="button" onClick={done}>
          <ArrowRight /> {tx("Back")}
        </button>
      </div>
      <div className="choice-cards">
        {[
          ["book", "A single book", "One book with its own file or link"],
          [
            "pack",
            "Series package",
            "Several books sold together at a lower price",
          ],
        ].map(([k, title, note]) => (
          <button
            type="button"
            key={k}
            className={kind === k ? "selected" : ""}
            onClick={() => setKind(k)}
          >
            <b>{tx(title)}</b>
            <small>{tx(note)}</small>
          </button>
        ))}
      </div>
      <div className="columns">
        <label>
          {tx("Title")}
          <input
            required
            maxLength={160}
            dir="auto"
            value={f.title}
            onChange={(e) => put({ title: e.target.value })}
          />
        </label>
        <label>
          {tx("Series")}
          <input
            maxLength={120}
            dir="auto"
            value={f.bookSeries}
            placeholder={tx("e.g. Attakallum")}
            onChange={(e) => put({ bookSeries: e.target.value })}
          />
        </label>
        <label>
          {tx("Part (optional)")}
          <input
            maxLength={120}
            dir="auto"
            value={f.part}
            placeholder={tx("e.g. Juz' Amma")}
            onChange={(e) => put({ part: e.target.value })}
          />
        </label>
        <label>
          {tx("Order in the series")}
          <input
            type="number"
            min={0}
            max={999}
            value={f.position}
            placeholder="1"
            onChange={(e) => put({ position: e.target.value })}
          />
        </label>
        <label>
          {tx("Age group")}
          <select
            value={f.ageGroup}
            onChange={(e) => put({ ageGroup: e.target.value })}
          >
            <option value="">—</option>
            {ageGroups.map((a) => (
              <option key={a} value={a}>
                {tx(a)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tx("Level")}
          <input
            maxLength={90}
            dir="auto"
            value={f.level}
            onChange={(e) => put({ level: e.target.value })}
          />
        </label>
        <label>
          {tx("Status")}
          <select
            value={f.status}
            onChange={(e) => put({ status: e.target.value })}
          >
            {["Published", "Draft", "Archived"].map((x) => (
              <option key={x} value={x}>
                {tx(x)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tx("Bundled course (optional)")}
          <select
            value={f.bundle}
            onChange={(e) => put({ bundle: e.target.value })}
          >
            <option value="">{tx("No course")}</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <small>
            {tx("Buying the book also enrols the buyer in this course.")}
          </small>
        </label>
      </div>
      <label>
        {tx("Description")}
        <textarea
          rows={4}
          maxLength={8000}
          dir="auto"
          value={f.body}
          onChange={(e) => put({ body: e.target.value })}
        />
      </label>
      {kind === "pack" ? (
        <fieldset className="stack">
          <legend>{tx("Books in the package")}</legend>
          {books.length < 2 ? (
            <small>{tx("Add at least two books first.")}</small>
          ) : (
            books
              .filter(
                (x) =>
                  f.pack.includes(x.id) ||
                  ((!f.bookSeries || x.bookSeries === f.bookSeries) &&
                    (!f.part || x.part === f.part)),
              )
              .sort((x, y) => (x.position ?? 999) - (y.position ?? 999))
              .map((x) => (
                <label key={x.id} className="check">
                  <input
                    type="checkbox"
                    style={{ width: "auto" }}
                    checked={f.pack.includes(x.id)}
                    onChange={(e) =>
                      put({
                        pack: e.target.checked
                          ? [...f.pack, x.id]
                          : f.pack.filter((id) => id !== x.id),
                      })
                    }
                  />{" "}
                  <span dir="auto">{x.title}</span>{" "}
                  <small>
                    {x.amount
                      ? x.amount + " " + (x.currency || "USD")
                      : tx("Free")}
                    {x.status !== "Published" ? " · " + tx(x.status) : ""}
                  </small>
                </label>
              ))
          )}
          <small>
            {f.pack.length} {tx("books")} · {tx("Price apart")}:{" "}
            {books
              .filter((x) => f.pack.includes(x.id))
              .reduce((n, x) => n + (x.amount || 0), 0)}{" "}
            {f.currency}
            {f.bookSeries ? " · " + tx("Showing books of this series") : ""}
          </small>
        </fieldset>
      ) : (
        <fieldset className="stack">
          <legend>{tx("The book")}</legend>
          <label>
            {tx("Book file (interactive HTML or PDF)")}
            <input
              type="file"
              accept=".html,.htm,text/html,application/pdf"
              onChange={(e) =>
                pick("file", e.target.files?.[0], (file) => put({ file }))
              }
            />
            <small>
              {loading === "file"
                ? tx("Uploading…")
                : f.file
                  ? tx("Uploaded file attached")
                  : tx(
                      "HTML books are read in a protected viewer inside the platform.",
                    )}
            </small>
          </label>
          <label>
            {tx("Or an interactive link")}
            <input
              type="url"
              dir="ltr"
              placeholder="https://"
              value={f.url}
              onChange={(e) => put({ url: e.target.value })}
            />
          </label>
        </fieldset>
      )}
      <label>
        {tx("Preview video (optional)")}
        <input
          type="url"
          dir="ltr"
          placeholder="https://muse.ai/v/…  ·  https://youtube.com/watch?v=…"
          value={f.video}
          onChange={(e) => put({ video: e.target.value })}
        />
        <small>
          {tx(
            "Use the link of one video (muse.ai/v/…, YouTube or Vimeo). Collection links cannot be shown.",
          )}
        </small>
      </label>
      <fieldset className="stack">
        <legend>{tx("Cover and preview pages")}</legend>
        <div className="media-pick">
          <div className="cover-preview">
            {f.cover ? (
              <img src={"/api/files/" + f.cover} alt="" />
            ) : (
              <BookOpen />
            )}
          </div>
          <label>
            {tx("Cover image")}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) =>
                pick("cover", e.target.files?.[0], (cover) => put({ cover }))
              }
            />
            {loading === "cover" && <small>{tx("Uploading…")}</small>}
          </label>
        </div>
        <label>
          {tx("Preview pages (up to 8 images)")}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            disabled={f.previews.length >= 8}
            onChange={async (e) => {
              const files = [...(e.target.files || [])].slice(
                0,
                8 - f.previews.length,
              );
              load("previews");
              fail("");
              try {
                const ids: string[] = [];
                for (const file of files) ids.push(await upload(file));
                set((v) => ({
                  ...v,
                  previews: [...v.previews, ...ids].slice(0, 8),
                }));
              } catch (x: any) {
                fail(tx(x.message));
              } finally {
                load("");
              }
            }}
          />
          <small>
            {loading === "previews"
              ? tx("Uploading…")
              : tx(
                  "Visitors see these pages before buying. The book itself stays private.",
                )}
          </small>
        </label>
        <div className="preview-strip">
          {f.previews.map((id, i) => (
            <div key={id + i}>
              <img src={"/api/files/" + id} alt="" />
              <button
                type="button"
                className="icon"
                title={tx("Remove")}
                onClick={() =>
                  put({ previews: f.previews.filter((_, k) => k !== i) })
                }
              >
                <X />
              </button>
            </div>
          ))}
        </div>
      </fieldset>
      <fieldset className="columns">
        <legend>{tx("Price")}</legend>
        <label>
          {tx("Access")}
          <select
            value={f.mode}
            onChange={(e) => put({ mode: e.target.value })}
          >
            <option value="Purchase">{tx("Sold in the store")}</option>
            <option value="Included">
              {tx("Included with the library plan")}
            </option>
          </select>
        </label>
        <label>
          {tx("Currency")}
          <select
            value={f.currency}
            onChange={(e) => put({ currency: e.target.value })}
          >
            {currencies.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          {tx("Price")} <small>{tx("(empty for free)")}</small>
          <input
            type="number"
            min={0}
            step="0.01"
            value={f.amount}
            onChange={(e) => put({ amount: e.target.value })}
          />
        </label>
        <label>
          {tx("Sale price (optional)")}
          <input
            type="number"
            min={0}
            step="0.01"
            value={f.salePrice}
            onChange={(e) => put({ salePrice: e.target.value })}
          />
        </label>
        {f.salePrice && (
          <>
            <label>
              {tx("Sale starts")}
              <input
                type="datetime-local"
                value={f.saleStart}
                onChange={(e) => put({ saleStart: e.target.value })}
              />
            </label>
            <label>
              {tx("Sale ends")}
              <input
                type="datetime-local"
                value={f.saleEnd}
                onChange={(e) => put({ saleEnd: e.target.value })}
              />
            </label>
          </>
        )}
      </fieldset>
      {problem && <p role="alert">{problem}</p>}
      <div className="row">
        <button className="primary" disabled={busy || !!loading}>
          {tx("Save")}
        </button>
        <button type="button" onClick={done}>
          {tx("Cancel")}
        </button>
      </div>
    </form>
  );
}

export function CouponsAdmin({
  rows,
  busy,
  send,
}: {
  rows: Row[];
  busy: boolean;
  send: (p: any) => Promise<boolean>;
}) {
  const [editing, edit] = useState<Row | null | undefined>();
  const coupons = rows.filter((r) => r.kind === "coupon");
  const state = { version: 0, users: [], rows };
  return (
    <div className="stack store-admin">
      <div className="panel row between">
        <h2>
          <Ticket /> {tx("Coupons")}
        </h2>
        <button type="button" className="primary" onClick={() => edit(null)}>
          <Plus /> {tx("Add a coupon")}
        </button>
      </div>
      {editing !== undefined && (
        <form
          className="panel stack"
          onSubmit={async (e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            const ok = await send({
              action: "saveCoupon",
              id: editing?.id,
              ...data,
              end: data.end ? new Date(String(data.end)).toISOString() : "",
            });
            if (ok) edit(undefined);
          }}
        >
          <div className="columns">
            <label>
              {tx("Code")}
              <input
                name="code"
                required
                dir="ltr"
                maxLength={30}
                defaultValue={editing?.code}
                style={{ textTransform: "uppercase" }}
              />
            </label>
            <label>
              {tx("Discount type")}
              <select name="mode" defaultValue={editing?.mode || "Percent"}>
                <option value="Percent">{tx("Percentage")}</option>
                <option value="Amount">{tx("Fixed amount")}</option>
              </select>
            </label>
            <label>
              {tx("Value")}
              <input
                name="amount"
                type="number"
                min={0.01}
                step="0.01"
                required
                defaultValue={editing?.amount}
              />
            </label>
            <label>
              {tx("Currency (fixed amount)")}
              <select name="currency" defaultValue={editing?.currency || "USD"}>
                {currencies.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              {tx("Ends")} {tx("(optional)")}
              <input
                name="end"
                type="datetime-local"
                defaultValue={localDate(editing?.end)}
              />
            </label>
            <label>
              {tx("Usage limit")} {tx("(optional)")}
              <input
                name="limit"
                type="number"
                min={0}
                defaultValue={editing?.limit}
              />
            </label>
            <label>
              {tx("Status")}
              <select name="status" defaultValue={editing?.status || "Active"}>
                <option value="Active">{tx("Active")}</option>
                <option value="Disabled">{tx("Disabled")}</option>
              </select>
            </label>
          </div>
          <div className="row">
            <button className="primary" disabled={busy}>
              {tx("Save")}
            </button>
            <button type="button" onClick={() => edit(undefined)}>
              {tx("Cancel")}
            </button>
          </div>
        </form>
      )}
      <div className="panel scroll">
        {coupons.length ? (
          <table>
            <thead>
              <tr>
                <th>{tx("Code")}</th>
                <th>{tx("Discount")}</th>
                <th>{tx("Used")}</th>
                <th>{tx("Ends")}</th>
                <th>{tx("Status")}</th>
                <th>{tx("Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td dir="ltr">
                    <b>{c.code}</b>
                  </td>
                  <td>
                    {c.mode === "Percent"
                      ? c.amount + "%"
                      : money(c.amount || 0, c.currency)}
                  </td>
                  <td>
                    {couponUses(state as any, c.id)}
                    {c.limit ? " / " + c.limit : ""}
                  </td>
                  <td>{c.end ? new Date(c.end).toLocaleDateString() : "—"}</td>
                  <td>
                    <span
                      className={
                        "tag " + (c.status === "Active" ? "Active" : "")
                      }
                    >
                      {tx(c.status)}
                    </span>
                  </td>
                  <td>
                    <button type="button" onClick={() => edit(c)}>
                      <Pencil /> {tx("Edit")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty">
            <Ticket />
            <p>{tx("No coupons yet.")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
