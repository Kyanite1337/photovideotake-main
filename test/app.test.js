const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const request = require("supertest");

const { createApp } = require("../src/app");

function makeTempRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "quick-media-pickup-"));
}

function makeApp() {
  const root = makeTempRoot();
  return {
    app: createApp({
      uploadDir: path.join(root, "uploads"),
      dataFile: path.join(root, "data", "files.json"),
      cleanupOnStart: false
    }),
    root
  };
}

test("uploads a media file and exposes a scan-ready public URL", async () => {
  const { app, root } = makeApp();
  const filePath = path.join(root, "sample.txt");
  fs.writeFileSync(filePath, "hello customer");

  const response = await request(app)
    .post("/api/upload")
    .attach("media", filePath)
    .expect(201);

  assert.match(response.body.id, /^[a-f0-9]{24}$/);
  assert.equal(response.body.originalName, "sample.txt");
  assert.equal(response.body.size, 14);
  assert.equal(response.body.mimeType, "text/plain");
  assert.equal(response.body.url, `/f/${response.body.id}`);
  assert.equal(response.body.downloadUrl, `/api/file/${response.body.id}/download`);
  assert.ok(response.body.expiresAt);
});

test("rejects files larger than 30MB", async () => {
  const { app, root } = makeApp();
  const filePath = path.join(root, "large.bin");
  fs.writeFileSync(filePath, Buffer.alloc(30 * 1024 * 1024 + 1));

  const response = await request(app)
    .post("/api/upload")
    .attach("media", filePath)
    .expect(413);

  assert.equal(response.body.error, "文件不能超过 30MB");
});

test("lists uploaded files for merchant dashboard", async () => {
  const { app, root } = makeApp();
  const filePath = path.join(root, "photo.jpg");
  fs.writeFileSync(filePath, "jpg");

  const upload = await request(app)
    .post("/api/upload")
    .attach("media", filePath)
    .expect(201);

  const response = await request(app).get("/api/files").expect(200);

  assert.equal(response.body.files.length, 1);
  assert.equal(response.body.files[0].id, upload.body.id);
  assert.equal(response.body.files[0].originalName, "photo.jpg");
});

test("returns public file details and downloads the stored file", async () => {
  const { app, root } = makeApp();
  const filePath = path.join(root, "clip.mp4");
  fs.writeFileSync(filePath, "video bytes");

  const upload = await request(app)
    .post("/api/upload")
    .attach("media", filePath)
    .expect(201);

  const details = await request(app)
    .get(`/api/file/${upload.body.id}`)
    .expect(200);

  assert.equal(details.body.originalName, "clip.mp4");
  assert.equal(details.body.downloadUrl, `/api/file/${upload.body.id}/download`);

  const download = await request(app)
    .get(`/api/file/${upload.body.id}/download`)
    .expect(200);

  assert.equal(download.body.toString(), "video bytes");
  assert.equal(download.headers["content-disposition"].includes("clip.mp4"), true);
});

test("cleanup removes files older than 24 hours", async () => {
  const { app, root } = makeApp();
  const filePath = path.join(root, "old.jpg");
  fs.writeFileSync(filePath, "old");

  const upload = await request(app)
    .post("/api/upload")
    .attach("media", filePath)
    .expect(201);

  const dataFile = path.join(root, "data", "files.json");
  const records = JSON.parse(fs.readFileSync(dataFile, "utf8"));
  records[0].createdAt = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
  records[0].expiresAt = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  fs.writeFileSync(dataFile, JSON.stringify(records, null, 2));

  await request(app).post("/api/cleanup").expect(200);
  await request(app).get(`/api/file/${upload.body.id}`).expect(404);
});
