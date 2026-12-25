import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT || 4173);

function renderStack(mode) {
  const m = mode;
  return `
    <div class="readme-sheet ${m}">
      <div class="sheet-badge">${m.toUpperCase()} MODE · GitHub README width (896px)</div>
      <div class="stack">
        <img class="full" src="/profile/cards/header-${m}.svg" alt="Header" />
        <img class="full" src="/profile/cards/about-${m}.svg" alt="About" />
        <img class="full" src="/profile/cards/stack-${m}.svg" alt="Stack" />
        <div class="pair">
          <img src="/profile/cards/stats-${m}.svg" alt="Stats" />
          <img src="/profile/cards/languages-${m}.svg" alt="Languages" />
        </div>
        <img class="full" src="/profile/cards/streak-${m}.svg" alt="Streak" />
        <img class="full" src="/profile/cards/projects-heading-${m}.svg" alt="Projects" />
        <div class="pair">
          <img src="/profile/cards/project-0-${m}.svg" alt="Project 1" />
          <img src="/profile/cards/project-1-${m}.svg" alt="Project 2" />
        </div>
        <div class="pair">
          <img src="/profile/cards/project-2-${m}.svg" alt="Project 3" />
          <img src="/profile/cards/project-3-${m}.svg" alt="Project 4" />
        </div>
        <div class="quad">
          <img src="/profile/cards/link-0-${m}.svg" alt="Link 1" />
          <img src="/profile/cards/link-1-${m}.svg" alt="Link 2" />
          <img src="/profile/cards/link-2-${m}.svg" alt="Link 3" />
          <img src="/profile/cards/link-3-${m}.svg" alt="Link 4" />
        </div>
        <img class="full" src="/profile/cards/footer-${m}.svg" alt="Footer" />
      </div>
    </div>
  `;
}

const HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>tahaaltun0 · GitHub Profile README Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      background: #090b10;
      color: #e6edf3;
    }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 24px;
      background: rgba(13, 17, 23, 0.92);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid #30363d;
    }
    .topbar h1 {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 0.02em;
    }
    .controls {
      display: flex;
      gap: 8px;
    }
    button {
      background: #21262d;
      color: #c9d1d9;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 6px 12px;
      font-size: 13px;
      cursor: pointer;
    }
    button.active {
      background: #e1141a;
      border-color: #ff5a5e;
      color: #fff;
    }
    .stage {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 32px;
      padding: 28px 20px 64px;
    }
    .readme-sheet {
      width: 100%;
      max-width: 944px;
      border-radius: 12px;
      padding: 24px;
      border: 1px solid #30363d;
    }
    .readme-sheet.dark {
      background: #0d1117;
      border-color: #30363d;
      color: #c9d1d9;
    }
    .readme-sheet.light {
      background: #ffffff;
      border-color: #d0d7de;
      color: #1f2328;
    }
    .sheet-badge {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.08em;
      opacity: 0.65;
      margin-bottom: 16px;
    }
    .stack {
      max-width: 896px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .stack img {
      display: block;
      height: auto;
    }
    .stack img.full {
      width: 100%;
    }
    .pair {
      display: flex;
      justify-content: space-between;
      gap: 2%;
    }
    .pair img {
      width: 49%;
    }
    .quad {
      display: flex;
      justify-content: space-between;
      gap: 2.66%;
    }
    .quad img {
      width: 23%;
    }
    body[data-view="dark"] .readme-sheet.light { display: none; }
    body[data-view="light"] .readme-sheet.dark { display: none; }
  </style>
</head>
<body data-view="both">
  <div class="topbar">
    <h1>tahaaltun0 / README.md — Local Preview</h1>
    <div class="controls">
      <button data-mode="both" class="active">Both (Dark + Light)</button>
      <button data-mode="dark">Dark only</button>
      <button data-mode="light">Light only</button>
    </div>
  </div>
  <main class="stage">
    ${renderStack("dark")}
    ${renderStack("light")}
  </main>
  <script>
    document.querySelectorAll("button[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.body.dataset.view = btn.dataset.mode;
        document.querySelectorAll("button[data-mode]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      });
    });
  </script>
</body>
</html>`;

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  if (urlPath === "/" || urlPath === "/index.html") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(HTML);
    return;
  }

  if (urlPath.startsWith("/profile/cards/") && urlPath.endsWith(".svg")) {
    const safeName = path.basename(urlPath);
    const filePath = path.join(ROOT, "profile", "cards", safeName);
    try {
      const content = await fs.readFile(filePath);
      res.writeHead(200, { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "no-store" });
      res.end(content);
      return;
    } catch {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
  }

  res.writeHead(404);
  res.end("Not found");
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Preview server running at http://127.0.0.1:${PORT}`);
});
