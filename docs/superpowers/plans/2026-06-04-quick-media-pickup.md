# Quick Media Pickup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a quickly deployable H5 system where merchants upload photos/videos under 30MB and customers scan a QR code to preview or download them.

**Architecture:** A small Node.js/Express app serves both API and static H5 pages. Uploaded files are stored in `uploads/` with JSON metadata in `data/files.json`, random IDs, and a scheduled cleanup for files older than 24 hours.

**Tech Stack:** Node.js, Express, Multer, node:test, Supertest, native HTML/CSS/JavaScript, QRCode.js via CDN.

---

### Task 1: Backend Contract Tests

**Files:**
- Create: `package.json`
- Create: `test/app.test.js`

- [x] Add npm scripts and test dependencies.
- [x] Add tests for upload success, 30MB size rejection, public file lookup, download, listing, and expired cleanup.
- [x] Run `npm test` and confirm failure because `src/app.js` is not implemented.

### Task 2: Express Backend

**Files:**
- Create: `src/app.js`
- Create: `src/storage.js`
- Create: `src/server.js`
- Create: `uploads/.gitkeep`
- Create: `data/.gitkeep`

- [x] Implement JSON metadata storage.
- [x] Implement upload validation and random IDs.
- [x] Implement public file detail and download routes.
- [x] Implement cleanup of files older than 24 hours.
- [x] Run `npm test` and confirm pass.

### Task 3: Merchant And Customer H5

**Files:**
- Create: `public/admin.html`
- Create: `public/file.html`
- Create: `public/styles.css`
- Create: `public/admin.js`
- Create: `public/file.js`

- [x] Build `/admin` upload page with file picker, status, QR code, share link, and recent files.
- [x] Build `/f/:id` customer page with preview and download.
- [x] Keep the UI responsive for phone scanning and desktop merchant usage.

### Task 4: Deployment Docs And Verification

**Files:**
- Create: `README.md`

- [x] Document Windows local deployment and cloud deployment.
- [x] Start the app locally and open `/admin` in the in-app browser.
- [x] Verify upload page renders and API tests pass.
