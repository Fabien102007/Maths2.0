/* Lance tests/e2e.html dans Chromium headless via un petit serveur statique local. */
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "..");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json", ".mp4": "video/mp4" };
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
server.listen(0, "127.0.0.1", async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  let code = 1;
  try {
    const page = await browser.newPage();
    page.on("console", m => { if (m.type()==="error") console.log("console:", m.text().slice(0,200)); });
    await page.goto("http://localhost:" + server.address().port + "/tests/e2e.html");
    await page.waitForFunction(() => window.e2eReport, null, { timeout: 40000 });
    const report = await page.evaluate(() => window.e2eReport);
    console.log("e2e :", JSON.stringify(report));
    if (report.failed) console.log(await page.locator("li.ko").allTextContents());
    code = report.failed ? 1 : 0;
  } catch (e) { console.error(e.message); }
  await browser.close(); server.close(); process.exit(code);
});
