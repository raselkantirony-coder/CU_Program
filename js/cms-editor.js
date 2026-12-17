/**
 * ============================================================================
 * Client Live Visual Edit Mode & GitHub Direct Commit Engine
 * Allows the client to click & edit any text on the live GitHub Pages site,
 * then either:
 *   (A) Commit & Save directly to GitHub repo's data/site-content.json (via GitHub API)
 *   (B) Download site-content.json & send via WhatsApp (zero token needed)
 *   (C) Copy edited text summary to WhatsApp
 * Developed by: Rasel Kanti Rony
 * ============================================================================
 */

window.CUHisCmsEditor = (function () {
  const DRAFT_KEY = "cuhis_cms_draft_texts_v2";
  const GH_SETTINGS_KEY = "cuhis_github_cms_settings_v2";

  let editActive = false;
  let baselineTexts = {};
  let currentTexts = {};

  function notify(msg, type = "info") {
    if (typeof window.showGlobalAlert === "function") {
      window.showGlobalAlert(msg, type);
    } else {
      alert(msg);
    }
  }

  // UTF-8 safe Base64 encode for GitHub Contents API
  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  function collectDomTexts() {
    const map = {};
    document.querySelectorAll("[data-cms-key]").forEach((el) => {
      map[el.dataset.cmsKey] = el.textContent.trim();
    });
    return map;
  }

  function applyTextsToDom(textsMap) {
    if (!textsMap) return;
    document.querySelectorAll("[data-cms-key]").forEach((el) => {
      const k = el.dataset.cmsKey;
      if (Object.prototype.hasOwnProperty.call(textsMap, k) && typeof textsMap[k] === "string") {
        el.textContent = textsMap[k];
      }
    });
  }

  function countChangedKeys() {
    let count = 0;
    Object.keys(currentTexts).forEach((k) => {
      if ((currentTexts[k] || "").trim() !== (baselineTexts[k] || "").trim()) count++;
    });
    return count;
  }

  function updateToolbarCounter() {
    const badge = document.getElementById("cmsChangesBadge");
    if (!badge) return;
    const n = countChangedKeys();
    badge.textContent = n > 0 ? `${n}টি পরিবর্তন (ড্রাফট সেভড)` : "কোনো পরিবর্তন নেই";
    badge.className = n > 0 ? "badge bg-warning text-dark rounded-pill px-3 py-2" : "badge bg-light text-dark rounded-pill px-3 py-2";
  }

  async function loadPublishedContent() {
    baselineTexts = collectDomTexts();
    try {
      const res = await fetch(`data/site-content.json?v=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json && json.texts) {
          baselineTexts = { ...baselineTexts, ...json.texts };
          applyTextsToDom(baselineTexts);
        }
      }
    } catch (e) {
      // Local file:// open fallback — DOM defaults remain active
    }

    currentTexts = { ...baselineTexts };
    try {
      const savedDraft = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (savedDraft && typeof savedDraft === "object") {
        currentTexts = { ...baselineTexts, ...savedDraft };
        applyTextsToDom(currentTexts);
      }
    } catch (e) {
      console.warn("Draft load skipped:", e);
    }
    updateToolbarCounter();
  }

  function setEditMode(enabled) {
    editActive = !!enabled;
    document.body.classList.toggle("cms-edit-active", editActive);

    const toolbar = document.getElementById("cmsFloatingToolbar");
    if (toolbar) toolbar.classList.toggle("d-none", !editActive);

    const toggleBtn = document.getElementById("toggleCmsEditBtn");
    if (toggleBtn) {
      toggleBtn.innerHTML = editActive
        ? `<i class="bi bi-check2-circle me-1"></i>এডিট মোড চালু আছে`
        : `<i class="bi bi-pencil-fill me-1"></i>ক্লায়েন্ট এডিট মোড`;
      toggleBtn.classList.toggle("btn-warning", editActive);
      toggleBtn.classList.toggle("text-dark", editActive);
      toggleBtn.classList.toggle("btn-outline-warning", !editActive);
    }

    document.querySelectorAll("[data-cms-key]").forEach((el) => {
      el.contentEditable = editActive ? "true" : "false";
      el.spellcheck = false;
    });

    if (editActive) {
      notify("ক্লায়েন্ট এডিট মোড চালু হয়েছে! পেজের যেকোনো হলুদ বর্ডারযুক্ত লেখায় ক্লিক করে সরাসরি পরিবর্তন করুন।", "warning");
      updateToolbarCounter();
    }
  }

  function buildExportPayload(authorName = "Client Editor") {
    return {
      meta: {
        version: "2.0",
        lastUpdated: new Date().toISOString(),
        updatedBy: authorName
      },
      texts: { ...currentTexts }
    };
  }

  function downloadJsonFile() {
    const payload = buildExportPayload("Client JSON Export");
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "site-content.json";
    a.click();
    URL.revokeObjectURL(url);
    notify("site-content.json ফাইলটি ডাউনলোড হয়েছে! এটি ডেভেলপারকে WhatsApp-এ পাঠালেই অথবা GitHub-এর data/ ফোল্ডারে দিলেই লাইভ আপডেট হবে।", "success");
  }

  function copyChangesForWhatsApp() {
    const lines = ["*ইতিহাস বিভাগ হীরক জয়ন্তী — কন্টেন্ট পরিবর্তনের তালিকা:*"];
    let changed = 0;
    Object.keys(currentTexts).forEach((k) => {
      if ((currentTexts[k] || "").trim() !== (baselineTexts[k] || "").trim()) {
        changed++;
        lines.push(`${changed}. [${k}]: ${currentTexts[k]}`);
      }
    });
    if (changed === 0) {
      notify("এখনো কোনো লেখা পরিবর্তন করা হয়নি।", "warning");
      return;
    }
    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      notify(`${changed}টি পরিবর্তিত লেখা কপি হয়েছে! এখন WhatsApp-এ পেস্ট করে পাঠাতে পারবেন।`, "success");
    }).catch(() => {
      notify("কপি করা যায়নি, অনুগ্রহ করে JSON ডাউনলোড বাটন ব্যবহার করুন।", "warning");
    });
  }

  function getSavedGitHubSettings() {
    const def = window.CUHIS_CONFIG.GITHUB_CMS || {};
    try {
      const saved = JSON.parse(localStorage.getItem(GH_SETTINGS_KEY) || "null");
      return {
        owner: saved?.owner || def.owner || "raselkantirony-coder",
        repo: saved?.repo || def.repo || "cu-history-diamond-jubilee",
        branch: saved?.branch || def.branch || "main",
        filePath: saved?.filePath || def.filePath || "data/site-content.json",
        token: saved?.token || ""
      };
    } catch {
      return { owner: def.owner, repo: def.repo, branch: def.branch, filePath: def.filePath, token: "" };
    }
  }

  // Real GitHub REST API Direct Commit to data/site-content.json
  async function commitDirectToGitHub({ owner, repo, branch, filePath, token, commitMessage }) {
    if (!owner || !repo || !token) {
      throw new Error("GitHub Owner, Repository Name এবং Fine-Grained Token আবশ্যক।");
    }

    // Persist settings in local browser only
    localStorage.setItem(GH_SETTINGS_KEY, JSON.stringify({ owner, repo, branch, filePath, token }));

    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${filePath}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };

    // 1. Get existing file SHA (if it exists)
    let sha = undefined;
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
    if (getRes.ok) {
      const fileInfo = await getRes.json();
      sha = fileInfo.sha;
    } else if (getRes.status !== 404) {
      const err = await getRes.json().catch(() => ({}));
      throw new Error(err.message || `GitHub ফাইল পড়া যায়নি (HTTP ${getRes.status})`);
    }

    // 2. PUT updated JSON content directly into GitHub
    const payload = buildExportPayload(`GitHub Live Edit (${owner})`);
    const contentBase64 = utf8ToBase64(JSON.stringify(payload, null, 2));

    const putRes = await fetch(apiUrl, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: commitMessage || "Update site content via Client Live Edit Mode",
        content: contentBase64,
        branch,
        ...(sha ? { sha } : {})
      })
    });

    const putData = await putRes.json().catch(() => ({}));
    if (!putRes.ok) {
      throw new Error(putData.message || `GitHub Commit ব্যর্থ হয়েছে (HTTP ${putRes.status})`);
    }

    // Sync local baseline after successful commit
    baselineTexts = { ...currentTexts };
    localStorage.removeItem(DRAFT_KEY);
    updateToolbarCounter();
    return putData;
  }

  function init() {
    loadPublishedContent();

    // Live input listener for all contenteditable CMS nodes
    document.addEventListener("input", (e) => {
      if (!editActive) return;
      const el = e.target.closest("[data-cms-key]");
      if (!el) return;
      currentTexts[el.dataset.cmsKey] = el.textContent.trim();
      localStorage.setItem(DRAFT_KEY, JSON.stringify(currentTexts));
      updateToolbarCounter();
    });

    // Prevent clicking links inside editable elements while editing
    document.addEventListener("click", (e) => {
      if (!editActive) return;
      if (e.target.closest("[data-cms-key]") && e.target.closest("a")) {
        e.preventDefault();
      }
    });

    // Top bar toggle button
    document.getElementById("toggleCmsEditBtn")?.addEventListener("click", () => setEditMode(!editActive));
    document.getElementById("cmsExitBtn")?.addEventListener("click", () => setEditMode(false));
    document.getElementById("cmsDownloadJsonBtn")?.addEventListener("click", downloadJsonFile);
    document.getElementById("cmsCopySummaryBtn")?.addEventListener("click", copyChangesForWhatsApp);

    // Reset local draft
    document.getElementById("cmsResetDraftBtn")?.addEventListener("click", () => {
      if (!confirm("সকল অসংরক্ষিত পরিবর্তন মুছে আগের অবস্থায় ফিরিয়ে আনতে চান?")) return;
      localStorage.removeItem(DRAFT_KEY);
      currentTexts = { ...baselineTexts };
      applyTextsToDom(currentTexts);
      updateToolbarCounter();
      notify("সকল পরিবর্তন পূর্বের অবস্থায় ফিরিয়ে আনা হয়েছে।", "info");
    });

    // Import JSON file to preview/apply immediately
    document.getElementById("cmsImportJsonInput")?.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          const incoming = parsed.texts || parsed;
          currentTexts = { ...currentTexts, ...incoming };
          applyTextsToDom(currentTexts);
          localStorage.setItem(DRAFT_KEY, JSON.stringify(currentTexts));
          updateToolbarCounter();
          notify("JSON কন্টেন্ট সফলভাবে লোড হয়েছে!", "success");
        } catch {
          notify("সঠিক JSON ফাইল নির্বাচন করুন।", "danger");
        }
      };
      reader.readAsText(file);
    });

    // Copy Shareable Client Edit Link (?edit=1)
    document.getElementById("cmsCopyEditLinkBtn")?.addEventListener("click", () => {
      const url = new URL(window.location.href);
      url.searchParams.set("edit", "1");
      navigator.clipboard.writeText(url.toString()).then(() => {
        notify("ক্লায়েন্ট এডিট লিংক (?edit=1) কপি হয়েছে! এই লিংক ক্লায়েন্টকে দিলে সরাসরি এডিট মোডে ওপেন হবে।", "success");
      }).catch(() => {
        prompt("এই লিংকটি কপি করে ক্লায়েন্টকে দিন:", url.toString());
      });
    });

    // GitHub Direct Commit Modal setup
    const ghModal = document.getElementById("githubCommitModal");
    if (ghModal) {
      ghModal.addEventListener("show.bs.modal", () => {
        const s = getSavedGitHubSettings();
        document.getElementById("ghOwnerInput").value = s.owner;
        document.getElementById("ghRepoInput").value = s.repo;
        document.getElementById("ghBranchInput").value = s.branch;
        document.getElementById("ghPathInput").value = s.filePath;
        document.getElementById("ghTokenInput").value = s.token;
      });
    }

    document.getElementById("githubCommitForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = document.getElementById("ghCommitSubmitBtn");
      btn.disabled = true;
      btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>GitHub-এ সেভ হচ্ছে...`;
      try {
        await commitDirectToGitHub({
          owner: document.getElementById("ghOwnerInput").value.trim(),
          repo: document.getElementById("ghRepoInput").value.trim(),
          branch: document.getElementById("ghBranchInput").value.trim() || "main",
          filePath: document.getElementById("ghPathInput").value.trim() || "data/site-content.json",
          token: document.getElementById("ghTokenInput").value.trim(),
          commitMessage: document.getElementById("ghCommitMsgInput").value.trim()
        });
        bootstrap.Modal.getInstance(ghModal)?.hide();
        notify("সফলভাবে GitHub-এ সরাসরি সেভ (Commit) হয়েছে! ৩০–৬০ সেকেন্ডের মধ্যে লাইভ সাইটে আপডেট হয়ে যাবে।", "success");
      } catch (err) {
        notify(`GitHub সেভ ব্যর্থ: ${err.message}`, "danger");
      } finally {
        btn.disabled = false;
        btn.innerHTML = `<i class="bi bi-cloud-upload-fill me-1"></i>GitHub-এ সরাসরি Commit ও সেভ করুন`;
      }
    });

    // Auto-open Client Edit Mode when URL contains ?edit=1
    const params = new URLSearchParams(window.location.search);
    if (params.get("edit") === "1" || params.get("edit") === "true") {
      setTimeout(() => setEditMode(true), 450);
    }
  }

  return { init, setEditMode, downloadJsonFile };
})();
