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

  const STORAGE_KEY = "smart_attendance_branches_v9";

  const FALLBACK_BRANCHES = {
    'Blaban Kafr Elshikh': { startTime: "09:00:00", shiftType: "variable" },
    'Blaban Maadi': { startTime: "09:00:00", shiftType: "variable" },
    'Blaban Hdayaq ALAhram': { startTime: "09:00:00", shiftType: "variable" },
    'Blaban Raml New': { startTime: "09:00:00", shiftType: "variable" },
    'Blaban Gesr Suez': { startTime: "09:00:00", shiftType: "variable" },
    'Blaban Tajmoaa 2': { startTime: "09:00:00", shiftType: "variable" },
    'Blaban Khosos': { startTime: "09:00:00", shiftType: "variable" },
    'Blaban Bitash': { startTime: "09:00:00", shiftType: "variable" },
    'Blaban Helwan': { startTime: "09:00:00", shiftType: "variable" },
    'Kunafa Maryotya': { startTime: "09:00:00", shiftType: "variable" },
    'Central Administration': { startTime: "09:00:00", shiftType: "fixed" },
    'HR Department - Delta': { startTime: "09:00:00", shiftType: "fixed" },
    'HR Branch Alex': { startTime: "09:00:00", shiftType: "fixed" },
    'HR Department': { startTime: "09:00:00", shiftType: "fixed" },
    'IT Department - Alex': { startTime: "09:00:00", shiftType: "fixed" },
    'HR Cairo Transfer': { startTime: "09:00:00", shiftType: "fixed" },
    'Tajmoaa Factory 1-1 - Cairo': { startTime: "06:00:00", shiftType: "variable" },
    'Tajmoaa Factory 1-2 - New Cairo': { startTime: "06:00:00", shiftType: "variable" },
    'EL-Obour Factory 1 New': { startTime: "06:00:00", shiftType: "variable" },
    'Tajmoaa Factory 1-4 - Cairo': { startTime: "06:00:00", shiftType: "variable" },
    'Kunafa Factory': { startTime: "06:00:00", shiftType: "variable" },
    'Factory 10th Ramadan 1-2': { startTime: "06:00:00", shiftType: "variable" },
    'EL-Obour Factory 3 - Cairo': { startTime: "06:00:00", shiftType: "variable" },
    'Tajmoaa Factory 1-3 - Cairo': { startTime: "06:00:00", shiftType: "variable" },
    'Factory 10th Ramadan 1': { startTime: "06:00:00", shiftType: "variable" },
    'Matroh Factory': { startTime: "06:00:00", shiftType: "variable" }
  };

  let activeBranchesMap = Object.assign({}, FALLBACK_BRANCHES);
  try {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) {
      const cachedMap = JSON.parse(cached);
      Object.keys(cachedMap || {}).forEach(function (name) {
        activeBranchesMap[name] = normalizeBranchConfig(cachedMap[name]);
      });
    }
  } catch (e) {}

  function normalizeBranchConfig(value) {
    if (typeof value === "string") {
      return { startTime: normalizeTimeFormat(value), shiftType: "variable" };
    }
    const v = value || {};
    return {
      startTime: normalizeTimeFormat(v.startTime || v.shiftStart || v["Shift Start"] || "09:00:00"),
      shiftType: String(v.shiftType || v.type || v["shiftType"] || "variable").trim().toLowerCase() === "fixed" ? "fixed" : "variable"
    };
  }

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
    const out = {};
    Object.keys(activeBranchesMap).forEach(function (name) {
      out[name] = normalizeBranchConfig(activeBranchesMap[name]);
    });
    return out;
  }

  function findBranchConfig(deviceName, areaName) {
    const map = getBranchesMap();
    const candidates = [deviceName, areaName].map(function (v) { return String(v || "").trim(); }).filter(Boolean);
    const entries = Object.entries(map);
    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i], lowerCand = cand.toLowerCase();
      if (map[cand]) return map[cand];
      for (let j = 0; j < entries.length; j++) {
        if (entries[j][0].toLowerCase() === lowerCand) return entries[j][1];
      }
      for (let j = 0; j < entries.length; j++) {
        const lk = entries[j][0].toLowerCase();
        if (lowerCand.includes(lk) || lk.includes(lowerCand)) return entries[j][1];
      }
    }
    const combined = candidates.join(" ").toLowerCase();
    return { startTime: (combined.includes("factory") || combined.includes("مصنع")) ? "06:00:00" : "09:00:00", shiftType: "variable" };
  }

  function getBranchStartSeconds(deviceName, areaName) {
    return timeStrToSeconds(findBranchConfig(deviceName, areaName).startTime);
  }

  function getBranchShiftType(deviceName, areaName) {
    return findBranchConfig(deviceName, areaName).shiftType;
  }

  function parseWorkbookToBranches(arrayBuffer) {
    if (typeof XLSX === "undefined") throw new Error("مكتبة قراءة الإكسيل XLSX غير محملة.");
    const wb = XLSX.read(arrayBuffer, { type: "array", cellDates: true });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
    const parsedMap = {};
    if (!rows.length) return parsedMap;

    let nameCol = 0, timeCol = 1, typeCol = 2, headerRow = -1;
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      const h = (rows[i] || []).map(v => String(v || "").toLowerCase().replace(/[\s_\-]/g, ""));
      const n = h.findIndex(v => v.includes("branchname") || v === "branch" || v.includes("devicename") || v.includes("اسم"));
      const t = h.findIndex(v => v.includes("shiftstart") || v.includes("starttime") || v.includes("بداية"));
      const s = h.findIndex(v => v.includes("shifttype") || v === "type" || v.includes("نوع"));
      if (n >= 0 || t >= 0 || s >= 0) { headerRow = i; nameCol = n >= 0 ? n : 0; timeCol = t >= 0 ? t : 1; typeCol = s >= 0 ? s : 2; break; }
    }

    for (let i = headerRow + 1; i < rows.length; i++) {
      const r = rows[i] || [];
      const name = String(r[nameCol] ?? "").trim();
      if (!name) continue;
      const rawTime = r[timeCol];
      let timeStr = "09:00:00";
      if (typeof rawTime === "number") {
        const totalSecs = Math.round((rawTime - Math.floor(rawTime)) * 86400);
        timeStr = [Math.floor(totalSecs / 3600) % 24, Math.floor((totalSecs % 3600) / 60), totalSecs % 60].map(v => String(v).padStart(2, "0")).join(":");
      } else if (rawTime instanceof Date && !isNaN(rawTime.getTime())) {
        timeStr = [rawTime.getHours(), rawTime.getMinutes(), rawTime.getSeconds()].map(v => String(v).padStart(2, "0")).join(":");
      } else if (String(rawTime ?? "").trim()) {
        timeStr = normalizeTimeFormat(rawTime);
      }
      const shiftType = String(r[typeCol] || "variable").trim().toLowerCase() === "fixed" ? "fixed" : "variable";
      parsedMap[name] = { startTime: timeStr, shiftType: shiftType };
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

  async function saveBranchToGitHubAuto(branchName, shiftStart, shiftType) {
    const cleanName = String(branchName || "").trim();
    if (!cleanName) {
      throw new Error("يرجى إدخال اسم الفرع أو الجهاز.");
    }
    const formattedTime = normalizeTimeFormat(shiftStart);
    const formattedType = String(shiftType || "variable").toLowerCase() === "fixed" ? "fixed" : "variable";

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

    mergedMap[cleanName] = { startTime: formattedTime, shiftType: formattedType };

    const sheetRows = [["Branch Name", "Shift Start", "shiftType"]];
    Object.entries(mergedMap).forEach(function (entry) {
      const cfg = normalizeBranchConfig(entry[1]);
      sheetRows.push([entry[0], cfg.startTime, cfg.shiftType]);
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(sheetRows);
    ws["!cols"] = [{ wch: 36 }, { wch: 16 }, { wch: 16 }];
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
  window.getBranchShiftType = getBranchShiftType;
  window.timeStrToSeconds = timeStrToSeconds;
  window.loadBranchesFromGitHubExcel = loadBranchesFromGitHubExcel;
  window.saveBranchToGitHubAuto = saveBranchToGitHubAuto;
})();
