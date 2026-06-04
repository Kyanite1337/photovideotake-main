const crypto = require("node:crypto");
const path = require("node:path");
const express = require("express");
const multer = require("multer");

const {
  addFile,
  cleanupExpired,
  ensureDir,
  findFile,
  listFiles
} = require("./storage");

const MAX_FILE_SIZE = 30 * 1024 * 1024;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function publicRecord(record) {
  return {
    id: record.id,
    originalName: record.originalName,
    size: record.size,
    mimeType: record.mimeType,
    createdAt: record.createdAt,
    expiresAt: record.expiresAt,
    url: `/f/${record.id}`,
    downloadUrl: `/api/file/${record.id}/download`
  };
}

function createApp(options = {}) {
  const app = express();
  const rootDir = path.resolve(__dirname, "..");
  const uploadDir = options.uploadDir || path.join(rootDir, "uploads");
  const dataFile = options.dataFile || path.join(rootDir, "data", "files.json");
  const publicDir = path.join(rootDir, "public");

  ensureDir(uploadDir);
  ensureDir(path.dirname(dataFile));

  if (options.cleanupOnStart !== false) {
    cleanupExpired(dataFile);
  }

  const upload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadDir),
      filename: (_req, file, cb) => {
        const id = crypto.randomBytes(12).toString("hex");
        cb(null, `${id}${path.extname(file.originalname)}`);
      }
    }),
    limits: {
      fileSize: MAX_FILE_SIZE
    }
  });

  app.use(express.json());
  app.use(express.static(publicDir));

  app.get("/", (_req, res) => {
    res.redirect("/admin");
  });

  app.get("/admin", (_req, res) => {
    res.sendFile(path.join(publicDir, "admin.html"));
  });

  app.get("/f/:id", (_req, res) => {
    res.sendFile(path.join(publicDir, "file.html"));
  });

  app.post("/api/upload", (req, res, next) => {
    upload.single("media")(req, res, (error) => {
      if (error) {
        return next(error);
      }

      if (!req.file) {
        return res.status(400).json({ error: "请选择要上传的照片或视频" });
      }

      const id = path.parse(req.file.filename).name;
      const createdAt = new Date();
      const record = addFile(dataFile, {
        id,
        originalName: req.file.originalname,
        filename: req.file.filename,
        path: req.file.path,
        size: req.file.size,
        mimeType: req.file.mimetype,
        createdAt: createdAt.toISOString(),
        expiresAt: new Date(createdAt.getTime() + ONE_DAY_MS).toISOString()
      });

      return res.status(201).json(publicRecord(record));
    });
  });

  app.get("/api/files", (_req, res) => {
    cleanupExpired(dataFile);
    res.json({ files: listFiles(dataFile).map(publicRecord) });
  });

  app.get("/api/file/:id", (req, res) => {
    cleanupExpired(dataFile);
    const record = findFile(dataFile, req.params.id);
    if (!record) {
      return res.status(404).json({ error: "文件不存在或已过期" });
    }

    return res.json(publicRecord(record));
  });

  app.get("/api/file/:id/download", (req, res) => {
    cleanupExpired(dataFile);
    const record = findFile(dataFile, req.params.id);
    if (!record) {
      return res.status(404).json({ error: "文件不存在或已过期" });
    }

    return res.download(record.path, record.originalName);
  });

  app.post("/api/cleanup", (_req, res) => {
    const removed = cleanupExpired(dataFile);
    res.json({ removed: removed.length });
  });

  app.use((error, _req, res, _next) => {
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "文件不能超过 30MB" });
    }

    return res.status(500).json({ error: "服务器处理失败" });
  });

  return app;
}

module.exports = {
  createApp,
  MAX_FILE_SIZE
};
