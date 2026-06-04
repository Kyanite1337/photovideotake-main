const fileInput = document.querySelector("#fileInput");
const dropzone = document.querySelector("#dropzone");
const uploadBtn = document.querySelector("#uploadBtn");
const clearBtn = document.querySelector("#clearBtn");
const statusBox = document.querySelector("#status");
const result = document.querySelector("#result");
const qrBox = document.querySelector("#qrcode");
const shareLink = document.querySelector("#shareLink");
const copyBtn = document.querySelector("#copyBtn");
const openLink = document.querySelector("#openLink");
const resultName = document.querySelector("#resultName");
const fileList = document.querySelector("#fileList");

let selectedFile = null;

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

function setStatus(message, isError = false) {
  statusBox.textContent = message;
  statusBox.classList.toggle("error", isError);
}

function selectFile(file) {
  selectedFile = file;
  uploadBtn.disabled = !file;
  setStatus(file ? `已选择：${file.name}（${formatSize(file.size)}）` : "");
}

function absoluteUrl(relativeUrl) {
  return new URL(relativeUrl, window.location.origin).toString();
}

function showResult(file) {
  const url = absoluteUrl(file.url);
  result.classList.add("show");
  resultName.textContent = file.originalName;
  shareLink.value = url;
  openLink.href = url;
  qrBox.innerHTML = "";

  if (window.QRCode) {
    new QRCode(qrBox, {
      text: url,
      width: 168,
      height: 168,
      correctLevel: QRCode.CorrectLevel.M
    });
  } else {
    qrBox.innerHTML = '<div class="empty-state">二维码库未加载，请复制链接给客户。</div>';
  }
}

async function loadFiles() {
  const response = await fetch("/api/files");
  const data = await response.json();

  if (!data.files.length) {
    fileList.innerHTML = '<div class="empty-state">还没有上传文件。</div>';
    return;
  }

  fileList.innerHTML = data.files.map((file) => {
    const url = absoluteUrl(file.url);
    return `
      <div class="file-item">
        <div class="file-name">${file.originalName}</div>
        <div class="file-meta">${formatSize(file.size)} · 过期 ${formatTime(file.expiresAt)}</div>
        <div class="file-actions">
          <a class="button secondary" href="${url}" target="_blank" rel="noreferrer">客户页</a>
          <button class="secondary" data-copy="${url}" type="button">复制</button>
        </div>
      </div>
    `;
  }).join("");
}

async function uploadSelectedFile() {
  if (!selectedFile) {
    setStatus("请先选择照片或视频", true);
    return;
  }

  if (selectedFile.size > 30 * 1024 * 1024) {
    setStatus("文件不能超过 30MB", true);
    return;
  }

  const form = new FormData();
  form.append("media", selectedFile);
  uploadBtn.disabled = true;
  setStatus("正在上传...");

  try {
    const response = await fetch("/api/upload", {
      method: "POST",
      body: form
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "上传失败");
    }

    showResult(data);
    setStatus("上传成功，二维码已生成。");
    await loadFiles();
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    uploadBtn.disabled = !selectedFile;
  }
}

fileInput.addEventListener("change", () => {
  selectFile(fileInput.files[0] || null);
});

dropzone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropzone.classList.add("dragging");
});

dropzone.addEventListener("dragleave", () => {
  dropzone.classList.remove("dragging");
});

dropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropzone.classList.remove("dragging");
  const file = event.dataTransfer.files[0];
  if (file) {
    fileInput.files = event.dataTransfer.files;
    selectFile(file);
  }
});

uploadBtn.addEventListener("click", uploadSelectedFile);

clearBtn.addEventListener("click", () => {
  fileInput.value = "";
  selectFile(null);
});

copyBtn.addEventListener("click", async () => {
  await navigator.clipboard.writeText(shareLink.value);
  setStatus("链接已复制。");
});

fileList.addEventListener("click", async (event) => {
  const target = event.target.closest("[data-copy]");
  if (!target) {
    return;
  }
  await navigator.clipboard.writeText(target.dataset.copy);
  setStatus("链接已复制。");
});

loadFiles().catch(() => {
  fileList.innerHTML = '<div class="empty-state">文件列表读取失败。</div>';
});
