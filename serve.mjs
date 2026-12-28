import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const files = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/style.css", ["style.css", "text/css; charset=utf-8"]],
  ...["main.js", "arena.js", "player.js", "screen.js"].map(name => [
    "/" + name, [name, "text/javascript; charset=utf-8"]
  ])
]);

createServer(async (request, response) => {
  const file = files.get(new URL(request.url, "http://localhost").pathname);
  if (!file) {
    response.writeHead(404).end("Not found");
    return;
  }
  try {
    const contents = await readFile(new URL(file[0], import.meta.url));
    response.writeHead(200, { "Content-Type": file[1] }).end(contents);
  } catch {
    response.writeHead(500).end("Unable to read file");
  }
}).listen(8000, "127.0.0.1", () => {
  console.log("Space Station FPS: http://localhost:8000");
});
