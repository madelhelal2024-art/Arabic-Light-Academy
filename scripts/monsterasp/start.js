// Starts the site on MonsterASP.NET (IIS with httpPlatformHandler).
// Vercel gives every request a trusted x-real-ip, which the sign-in and form
// limits count by. IIS instead appends the visitor's address to the end of
// x-forwarded-for. Anything before it, and any x-real-ip, came from the
// visitor and could be forged, so both headers are rewritten here.
const http = require("node:http");

function address(req) {
  const last = String(req.headers["x-forwarded-for"] || "").split(",").pop().trim();
  const bare = last.replace(/^\[(.+)\](:\d+)?$/, "$1").replace(/^(\d+\.\d+\.\d+\.\d+):\d+$/, "$1");
  return bare || req.socket.remoteAddress || "local";
}
const emit = http.Server.prototype.emit;
http.Server.prototype.emit = function (event, req, ...rest) {
  if (event === "request") {
    const ip = address(req);
    req.headers["x-real-ip"] = ip;
    req.headers["x-forwarded-for"] = ip;
  }
  return emit.call(this, event, req, ...rest);
};

process.env.NODE_ENV = "production";
process.env.HOSTNAME = "127.0.0.1"; // only IIS talks to this process

// Next.js builds each request address from this private host and port, so
// redirects (and the Google sign-in return) would send visitors to localhost.
// The visitor's own Host header is used instead, as on Vercel.
const Server = require("next/dist/server/next-server").default;
const { addRequestMeta } = require("next/dist/server/request-meta");
const attach = Server.prototype.attachRequestMeta;
if (!attach) throw Error("Next.js changed: review scripts/monsterasp/start.js");
let site;
try {
  site = new URL(process.env.ACADEMY_SITE_URL);
} catch {}
Server.prototype.attachRequestMeta = function (req, ...rest) {
  attach.call(this, req, ...rest);
  const host = req.headers.host || (site && site.host) || "localhost";
  const forwarded = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  const scheme = site && site.host === host ? site.protocol.slice(0, -1) : forwarded === "http" ? "http" : "https";
  addRequestMeta(req, "initURL", scheme + "://" + host + req.url);
};

require("./server.js");
