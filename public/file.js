const title = document.querySelector("#title");
const meta = document.querySelector("#meta");
const preview = document.querySelector("#preview");
const downloadBtn = document.querySelector("#downloadBtn");

function formatSize(bytes) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatTime(value) {
  return new Date(value).toLocaleString("zh-CN", {
    hour12: false,
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function currentFileId() {
  const parts = window.location.pathname.split("/").filter(Boolean);
  return parts[1] || "";
}

function renderPreview(file) {
  const src = file.downloadUrl;
  if (file.mimeType.startsWith("image/")) {
    preview.innerHTML = `<img src="${src}" alt="${file.originalName}">`;
    return;
  }

  if (file.mimeType.startsWith("video/")) {
    preview.innerHTML = `<video src="${src}" controls playsinline></video>`;
    return;
  }

  preview.innerHTML = '<div class="empty-state">该文件不支持在线预览，请直接下载。</div>';
}

async function loadFile() {
  const id = currentFileId();
  const response = await fetch(`/api/file/${id}`);
  const data = await response.json();

  if (!response.ok) {
    title.textContent = "文件不可用";
    meta.textContent = data.error || "文件不存在或已过期";
    preview.innerHTML = '<div class="empty-state">请联系商家重新上传。</div>';
    downloadBtn.style.display = "none";
    return;
  }

  title.textContent = data.originalName;
  meta.textContent = `${formatSize(data.size)} · 有效至 ${formatTime(data.expiresAt)}`;
  downloadBtn.href = data.downloadUrl;
  downloadBtn.setAttribute("download", data.originalName);
  renderPreview(data);
}

loadFile().catch(() => {
  title.textContent = "读取失败";
  meta.textContent = "网络异常，请刷新页面重试。";
  preview.innerHTML = '<div class="empty-state">暂时无法读取文件信息。</div>';
  downloadBtn.style.display = "none";
});
