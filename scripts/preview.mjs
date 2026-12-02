import { createServer } from "node:http";
import { open } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";

const root = fileURLToPath(new URL("../farmbook/", import.meta.url)).replace(/[/\\]$/, "");
const port = Number(process.env.FARMBOOK_PORT || 4173);
const types = {".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp",".woff2":"font/woff2",".txt":"text/plain; charset=utf-8"};
const server = createServer(async (request, response) => {
  if (!["GET", "HEAD"].includes(request.method)) {
    response.writeHead(405, {Allow:"GET, HEAD"}).end(); return;
  }
  let file;
  try {
    const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const target = resolve(root, "." + (path === "/" ? "/index.html" : path));
    if (!target.startsWith(root + sep)) { response.writeHead(403).end(); return; }
    file = await open(target, "r");
    const meta = await file.stat();
    if (!meta.isFile()) { response.writeHead(404).end(); return; }
    response.writeHead(200, {"Content-Type":types[extname(target)] || "application/octet-stream", "Content-Length":meta.size, "Cache-Control":"no-store", "X-Content-Type-Options":"nosniff"});
    if (request.method === "HEAD") response.end();
    else await pipeline(file.createReadStream({autoClose:false}), response);
  } catch {
    if (!response.headersSent) response.writeHead(404);
    response.end();
  } finally { await file?.close(); }
});
server.on("error", error => {
  console.error(error.code === "EADDRINUSE" ? "Preview port is busy. Set FARMBOOK_PORT to another port." : "Could not start the local preview.");
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () => console.log("Farmbook preview at http://127.0.0.1:" + server.address().port));
