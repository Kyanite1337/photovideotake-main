const fs = require("node:fs");
const path = require("node:path");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function readRecords(dataFile) {
  ensureDir(path.dirname(dataFile));
  if (!fs.existsSync(dataFile)) {
    return [];
  }

  const raw = fs.readFileSync(dataFile, "utf8").trim();
  if (!raw) {
    return [];
  }

  return JSON.parse(raw);
}

function writeRecords(dataFile, records) {
  ensureDir(path.dirname(dataFile));
  fs.writeFileSync(dataFile, JSON.stringify(records, null, 2));
}

function listFiles(dataFile) {
  return readRecords(dataFile).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

function addFile(dataFile, record) {
  const records = readRecords(dataFile);
  records.push(record);
  writeRecords(dataFile, records);
  return record;
}

function findFile(dataFile, id) {
  return readRecords(dataFile).find((record) => record.id === id) || null;
}

function cleanupExpired(dataFile, now = new Date()) {
  const records = readRecords(dataFile);
  const active = [];
  const removed = [];

  for (const record of records) {
    if (new Date(record.expiresAt).getTime() <= now.getTime()) {
      removed.push(record);
      if (record.path && fs.existsSync(record.path)) {
        fs.unlinkSync(record.path);
      }
    } else {
      active.push(record);
    }
  }

  writeRecords(dataFile, active);
  return removed;
}

module.exports = {
  addFile,
  cleanupExpired,
  ensureDir,
  findFile,
  listFiles
};
