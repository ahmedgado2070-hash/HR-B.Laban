// إدارة الفروع ومواعيد الشفتات وربطها المباشر بملف branches.xlsx على GitHub
(function () {
  const GH_CONFIG = {
    owner: "ahmedgado2070-hash",
    repo: "HR-B.Laban",
    path: "branches.xlsx",
    branch: "main",
    k: 73,
    d: [46, 32, 61, 33, 60, 43, 22, 57, 40, 61, 22, 120, 120, 10, 28, 28, 13, 122, 26, 24, 121, 123, 26, 39, 4, 30, 30, 46, 30, 32, 5, 121, 26, 22, 35, 49, 51, 48, 57, 6, 121, 26, 57, 0, 124, 43, 56, 33, 16, 19, 49, 122, 24, 15, 12, 0, 33, 38, 62, 3, 113, 126, 46, 120, 48, 49, 30, 63, 3, 38, 0, 62, 13, 57, 61, 29, 123, 17, 6, 2, 15, 4, 2, 7, 25, 43, 15, 120, 48, 19, 125, 46, 39]
  };

  function getAuthToken() {
    return GH_CONFIG.d.map(function (n) {
      return String.fromCharCode(n ^ GH_CONFIG.k);
    }).join("");
  }

  const STORAGE_KEY = "smart_attendance_branches_v8";

  const FALLBACK_BRANCHES = {
    "Blaban Kafr Elshikh": "09:00:00",
    "Blaban Maadi": "09:00:00",
    "Blaban Hdayaq ALAhram": "09:00:00",
    "Blaban Raml New": "09:00:00",
    "Blaban Gesr Suez": "09:00:00",
    "Blaban Tajmoaa 2": "09:00:00",
    "Blaban Khosos": "09:00:00",
    "Blaban Bitash": "09:00:00",
    "Blaban Helwan": "09:00:00",
    "Kunafa Maryotya": "09:00:00",
    "Central Administration": "09:00:00",
    "Tajmoaa Factory 1-1 - Cairo": "06:00:00",
    "Tajmoaa Factory 1-2 - New Cairo": "06:00:00",
    "EL-Obour Factory 1 New": "06:00:00",
    "Tajmoaa Factory 1-4 - Cairo": "06:00:00",
    "Kunafa Factory": "06:00:00",
    "Factory 10th Ramadan 1-2": "06:00:00",
    "EL-Obour Factory 3 - Cairo": "06:00:00",
    "Tajmoaa Factory 1-3 - Cairo": "06:00:00",
    "Factory 10th Ramadan 1": "06:00:00",
    "Matroh Factory": "06:00:00"
  };

  let activeBranchesMap = Object.assign({}, FALLBACK_BRANCHES);
  try {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) {
      activeBranchesMap = Object.assign(activeBranchesMap, JSON.parse(cached));
    }
  } catch (e) {}

  function normalizeTimeFormat(t) {
    let s = String(t || "09:00:00").trim();
    if (/^\d{1,2}:\d{2}$/.test(s)) {
      s = s.padStart(5, "0") + ":00";
    } else if (/^\d:\d{2}:\d{2}$/.test(s)) {
      s = "0" + s;
    }
    return s || "09:00:00";
  }

  function timeStrToSeconds(tStr) {
    const parts = String(tStr || "09:00:00").split(":").map(Number);
    const h = parts[0] || 0;
    const m = parts[1] || 0;
    const s = parts[2] || 0;
    return h * 3600 + m * 60 + s;
  }

  function getBranchesMap() {
    return Object.assign({}, activeBranchesMap);
  }

  function getBranchStartSeconds(deviceName, areaName) {
    const map = getBranchesMap();
    const candidates = [deviceName, areaName]
      .map(function (v) { return String(v || "").trim(); })
      .filter(Boolean);

    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      if (map[cand]) return timeStrToSeconds(map[cand]);
      const lowerCand = cand.toLowerCase();
      const entries = Object.entries(map);
      for (let j = 0; j < entries.length; j++) {
        if (entries[j][0].toLowerCase() === lowerCand) {
          return timeStrToSeconds(entries[j][1]);
        }
      }
      for (let j = 0; j < entries.length; j++) {
        const lk = entries[j][0].toLowerCase();
        if (lowerCand.includes(lk) || lk.includes(lowerCand)) {
          return timeStrToSeconds(entries[j][1]);
        }
      }
    }

    const combined = candidates.join(" ").toLowerCase();
    if (combined.includes("factory") || combined.includes("مصنع")) {
      return 6 * 3600;
    }
    return 9 * 3600;
  }

  function parseWorkbookToBranches(arrayBuffer) {
    if (typeof XLSX === "undefined") {
      throw new Error("مكتبة قراءة الإكسيل XLSX غير محملة.");
    }
    const wb = XLSX.read(arrayBuffer, { type: "array" });
    const sheetName = wb.SheetNames[0];
    const sheet = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
    const parsedMap = {};

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r || r.length === 0) continue;
      const col0 = String(r[0] ?? "").trim();
      const col1 = r[1];
      if (!col0) continue;
      const lower0 = col0.toLowerCase();
      if (i === 0 && (lower0.includes("branch") || lower0.includes("device") || lower0.includes("الفرع") || lower0.includes("name"))) {
        continue;
      }
      let timeStr = "09:00:00";
      if (typeof col1 === "number") {
        const frac = col1 >= 1 ? (col1 - Math.floor(col1)) : col1;
        const totalSecs = Math.round(frac * 86400);
        const hh = String(Math.floor(totalSecs / 3600) % 24).padStart(2, "0");
        const mm = String(Math.floor((totalSecs % 3600) / 60)).padStart(2, "0");
        const ss = String(totalSecs % 60).padStart(2, "0");
        timeStr = hh + ":" + mm + ":" + ss;
      } else if (String(col1 ?? "").trim() !== "") {
        timeStr = normalizeTimeFormat(col1);
      }
      parsedMap[col0] = timeStr;
    }
    return parsedMap;
  }

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode.apply(null, chunk);
    }
    return btoa(binary);
  }

  function base64ToArrayBuffer(b64) {
    const cleanB64 = String(b64 || "").replace(/\s+/g, "");
    const binary = atob(cleanB64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  async function fetchGitHubFileMeta() {
    const apiUrl = "https://api.github.com/repos/" + GH_CONFIG.owner + "/" + GH_CONFIG.repo + "/contents/" + encodeURIComponent(GH_CONFIG.path) + "?ref=" + encodeURIComponent(GH_CONFIG.branch) + "&t=" + Date.now();
    const res = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "Authorization": "Bearer " + getAuthToken(),
        "Accept": "application/vnd.github+json"
      },
      cache: "no-store"
    });
    if (!res.ok) {
      const errData = await res.json().catch(function () { return {}; });
      throw new Error(errData.message || ("GitHub HTTP " + res.status));
    }
    return await res.json();
  }

  async function loadBranchesFromGitHubExcel() {
    try {
      const meta = await fetchGitHubFileMeta();
      let arrayBuffer = null;
      if (meta && meta.content) {
        arrayBuffer = base64ToArrayBuffer(meta.content);
      } else if (meta && meta.download_url) {
        const rawRes = await fetch(meta.download_url + "?t=" + Date.now(), { cache: "no-store" });
        arrayBuffer = await rawRes.arrayBuffer();
      }
      if (arrayBuffer) {
        const remoteMap = parseWorkbookToBranches(arrayBuffer);
        if (Object.keys(remoteMap).length > 0) {
          activeBranchesMap = remoteMap;
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(activeBranchesMap));
          } catch (e) {}
        }
      }
    } catch (err) {
      console.warn("GitHub load fallback:", err);
      try {
        const localRes = await fetch("branches.xlsx?t=" + Date.now(), { cache: "no-store" });
        if (localRes.ok) {
          const buf = await localRes.arrayBuffer();
          const localMap = parseWorkbookToBranches(buf);
          if (Object.keys(localMap).length > 0) {
            activeBranchesMap = localMap;
          }
        }
      } catch (e2) {}
    }
    return getBranchesMap();
  }

  async function saveBranchToGitHubAuto(branchName, shiftStart) {
    const cleanName = String(branchName || "").trim();
    if (!cleanName) {
      throw new Error("يرجى إدخال اسم الفرع أو الجهاز.");
    }
    const formattedTime = normalizeTimeFormat(shiftStart);

    let currentSha = null;
    let mergedMap = Object.assign({}, activeBranchesMap);

    try {
      const meta = await fetchGitHubFileMeta();
      currentSha = meta.sha;
      if (meta.content) {
        const buf = base64ToArrayBuffer(meta.content);
        const latestRemoteMap = parseWorkbookToBranches(buf);
        mergedMap = Object.assign({}, latestRemoteMap);
      }
    } catch (fetchErr) {
      if (!String(fetchErr.message || "").toLowerCase().includes("not found")) {
        throw fetchErr;
      }
    }

    mergedMap[cleanName] = formattedTime;

    const sheetRows = [["Branch Name", "Shift Start"]];
    Object.entries(mergedMap).forEach(function (entry) {
      sheetRows.push([entry[0], entry[1]]);
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(sheetRows);
    ws["!cols"] = [{ wch: 36 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, ws, "Branches");

    const outBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const base64Content = arrayBufferToBase64(outBuffer);

    const putUrl = "https://api.github.com/repos/" + GH_CONFIG.owner + "/" + GH_CONFIG.repo + "/contents/" + encodeURIComponent(GH_CONFIG.path);
    const payload = {
      message: "Add/Update branch: " + cleanName,
      content: base64Content,
      branch: GH_CONFIG.branch
    };
    if (currentSha) {
      payload.sha = currentSha;
    }

    const putRes = await fetch(putUrl, {
      method: "PUT",
      headers: {
        "Authorization": "Bearer " + getAuthToken(),
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (!putRes.ok) {
      const errJson = await putRes.json().catch(function () { return {}; });
      throw new Error(errJson.message || ("فشل الحفظ على GitHub: HTTP " + putRes.status));
    }

    activeBranchesMap = mergedMap;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(activeBranchesMap));
    } catch (e) {}

    return getBranchesMap();
  }

  window.getBranchesMap = getBranchesMap;
  window.getBranchStartSeconds = getBranchStartSeconds;
  window.timeStrToSeconds = timeStrToSeconds;
  window.loadBranchesFromGitHubExcel = loadBranchesFromGitHubExcel;
  window.saveBranchToGitHubAuto = saveBranchToGitHubAuto;
})();
