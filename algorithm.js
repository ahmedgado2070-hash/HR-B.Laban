// خوارزمية معالجة الحضور والانصراف
// fixed: لا يتم ترحيل البصمات إلى يوم سابق أو لاحق.
// variable: يتم تطبيق قواعد الشفت المتغير.

function normalizeColName(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[\s_\-\/\\.]+/g, "")
    .trim();
}

function parseExcelDateTime(dateVal, timeVal) {
  let y = null, m = null, d = null;
  let hh = 0, mm = 0, ss = 0;
  let hasTime = false;

  if (dateVal instanceof Date && !isNaN(dateVal.getTime())) {
    y = dateVal.getFullYear();
    m = dateVal.getMonth() + 1;
    d = dateVal.getDate();

    if (
      dateVal.getHours() !== 0 ||
      dateVal.getMinutes() !== 0 ||
      dateVal.getSeconds() !== 0
    ) {
      hh = dateVal.getHours();
      mm = dateVal.getMinutes();
      ss = dateVal.getSeconds();
      hasTime = true;
    }
  } else if (typeof dateVal === "number" && dateVal > 20000) {
    const utcDays = Math.floor(dateVal - 25569);
    const utcValue = utcDays * 86400;
    const dateInfo = new Date(utcValue * 1000);

    y = dateInfo.getUTCFullYear();
    m = dateInfo.getUTCMonth() + 1;
    d = dateInfo.getUTCDate();

    const frac = dateVal - Math.floor(dateVal);

    if (frac > 0.00001) {
      const totalSecs = Math.round(frac * 86400);
      hh = Math.floor(totalSecs / 3600) % 24;
      mm = Math.floor((totalSecs % 3600) / 60);
      ss = totalSecs % 60;
      hasTime = true;
    }
  } else {
    const s = String(dateVal || "").trim();
    if (!s) return null;

    const parts = s.split(/[\sT]+/);
    const dPart = parts[0];

    const dMatchYMD = dPart.match(
      /^(\d{4})[\-\/](\d{1,2})[\-\/](\d{1,2})$/
    );

    const dMatchDMY = dPart.match(
      /^(\d{1,2})[\-\/](\d{1,2})[\-\/](\d{4})$/
    );

    if (dMatchYMD) {
      y = parseInt(dMatchYMD[1], 10);
      m = parseInt(dMatchYMD[2], 10);
      d = parseInt(dMatchYMD[3], 10);
    } else if (dMatchDMY) {
      const p1 = parseInt(dMatchDMY[1], 10);
      const p2 = parseInt(dMatchDMY[2], 10);

      y = parseInt(dMatchDMY[3], 10);

      if (p1 > 12) {
        d = p1;
        m = p2;
      } else if (p2 > 12) {
        m = p1;
        d = p2;
      } else {
        d = p1;
        m = p2;
      }
    }

    if (parts.length > 1) {
      const tParsed = parseTimeString(parts.slice(1).join(" "));

      if (tParsed) {
        hh = tParsed.hh;
        mm = tParsed.mm;
        ss = tParsed.ss;
        hasTime = true;
      }
    }
  }

  if (
    timeVal !== undefined &&
    timeVal !== null &&
    String(timeVal).trim() !== ""
  ) {
    if (timeVal instanceof Date && !isNaN(timeVal.getTime())) {
      hh = timeVal.getHours();
      mm = timeVal.getMinutes();
      ss = timeVal.getSeconds();
      hasTime = true;
    } else if (typeof timeVal === "number") {
      const frac =
        timeVal >= 1
          ? timeVal - Math.floor(timeVal)
          : timeVal;

      const totalSecs = Math.round(frac * 86400);

      hh = Math.floor(totalSecs / 3600) % 24;
      mm = Math.floor((totalSecs % 3600) / 60);
      ss = totalSecs % 60;
      hasTime = true;
    } else {
      const tParsed = parseTimeString(String(timeVal));

      if (tParsed) {
        hh = tParsed.hh;
        mm = tParsed.mm;
        ss = tParsed.ss;
        hasTime = true;
      }
    }
  }

  if (!y || !m || !d || !hasTime) return null;

  const dt = new Date(y, m - 1, d, hh, mm, ss, 0);

  if (isNaN(dt.getTime())) return null;

  return dt;
}

function parseTimeString(str) {
  const s = String(str || "").trim();

  const m = s.match(
    /(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM|ص|م)?/i
  );

  if (!m) return null;

  let hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const ss = m[3] ? parseInt(m[3], 10) : 0;

  const mer = (m[4] || "").toUpperCase();

  if ((mer === "PM" || mer === "م") && hh < 12) {
    hh += 12;
  }

  if ((mer === "AM" || mer === "ص") && hh === 12) {
    hh = 0;
  }

  return { hh, mm, ss };
}

function formatDateYMD(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");

  return `${y}-${m}-${d}`;
}

function formatTime12Hour(dt) {
  if (!dt) return "";

  let hh = dt.getHours();

  const mm = String(dt.getMinutes()).padStart(2, "0");
  const ss = String(dt.getSeconds()).padStart(2, "0");

  const ampm = hh >= 12 ? "PM" : "AM";

  hh = hh % 12;

  if (hh === 0) hh = 12;

  return `${String(hh).padStart(2, "0")}:${mm}:${ss} ${ampm}`;
}

function getSecondsOfDay(dt) {
  return (
    dt.getHours() * 3600 +
    dt.getMinutes() * 60 +
    dt.getSeconds()
  );
}

function addDaysToYMD(ymd, deltaDays) {
  const [y, m, d] = ymd.split("-").map(Number);

  const dt = new Date(
    y,
    m - 1,
    d + deltaDays,
    12,
    0,
    0
  );

  return formatDateYMD(dt);
}

function parsePunchState(raw) {
  const s = normalizeColName(raw);

  if (!s) return "UNKNOWN";

  if (
    s.includes("out") ||
    s.includes("exit") ||
    s.includes("خروج") ||
    s.includes("انصراف") ||
    s === "1" ||
    s === "checkout"
  ) {
    return "OUT";
  }

  if (
    s.includes("in") ||
    s.includes("entry") ||
    s.includes("دخول") ||
    s.includes("حضور") ||
    s === "0" ||
    s === "checkin"
  ) {
    return "IN";
  }

  return "UNKNOWN";
}

function findHeaderRowAndMap(matrix) {
  const aliases = {
    empId: [
      "employeeid",
      "empid",
      "id",
      "acno",
      "userid",
      "badgenumber",
      "personid",
      "كودالموظف",
      "الكود",
      "الرقم"
    ],

    firstName: [
      "firstname",
      "name",
      "employeename",
      "empname",
      "fullname",
      "الاسم",
      "اسمالموظف"
    ],

    date: [
      "date",
      "punchdate",
      "attdate",
      "التاريخ",
      "اليوم"
    ],

    time: [
      "time",
      "punchtime",
      "atttime",
      "الوقت",
      "الساعة"
    ],

    dateTime: [
      "datetime",
      "punchdatetime",
      "timestamp",
      "eventtime",
      "التاريخوالوقت"
    ],

    areaName: [
      "areaname",
      "area",
      "department",
      "dept",
      "الادارة",
      "المنطقة",
      "القسم"
    ],

    deviceName: [
      "devicename",
      "device",
      "terminal",
      "reader",
      "location",
      "branch",
      "الفرع",
      "الجهاز",
      "الماكينة"
    ],

    punchState: [
      "punchstate",
      "state",
      "status",
      "direction",
      "event",
      "inoutevent",
      "الحالة",
      "نوعالبصمة"
    ]
  };

  let bestRowIdx = -1;
  let bestScore = 0;
  let bestColMap = {};

  const maxScan = Math.min(matrix.length, 35);

  for (let r = 0; r < maxScan; r++) {
    const row = matrix[r] || [];

    const colMap = {};
    let score = 0;

    for (let c = 0; c < row.length; c++) {
      const norm = normalizeColName(row[c]);

      if (!norm) continue;

      for (const [field, keys] of Object.entries(aliases)) {
        if (colMap[field] !== undefined) continue;

        if (keys.includes(norm)) {
          colMap[field] = c;
          score += 2;
        } else if (
          keys.some(k => k.length >= 4 && norm.includes(k))
        ) {
          colMap[field] = c;
          score += 1;
        }
      }
    }

    if (
      (colMap.empId !== undefined ||
        colMap.firstName !== undefined) &&
      (colMap.date !== undefined ||
        colMap.dateTime !== undefined)
    ) {
      if (score > bestScore) {
        bestScore = score;
        bestRowIdx = r;
        bestColMap = colMap;
      }
    }
  }

  return {
    headerRowIdx: bestRowIdx,
    colMap: bestColMap
  };
}

/*
  معالجة ملف الحضور بالكامل
*/
function processAttendanceMatrix(matrix) {
  const { headerRowIdx, colMap } =
    findHeaderRowAndMap(matrix);

  if (headerRowIdx === -1) {
    return {
      rows: [],
      stats: {
        rawPunches: 0,
        totalDays: 0,
        missingCount: 0,
        shiftedNightCount: 0
      },
      error:
        "لم يتم العثور على صف العناوين (Employee ID, Date, Time, Device Name) في ملف الإكسيل."
    };
  }

  const rawRecords = [];

  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const row = matrix[r];

    if (!row || row.length === 0) continue;

    const empId =
      colMap.empId !== undefined
        ? String(row[colMap.empId] ?? "").trim()
        : "";

    const firstName =
      colMap.firstName !== undefined
        ? String(row[colMap.firstName] ?? "").trim()
        : "";

    if (!empId && !firstName) continue;

    const rawDate =
      colMap.date !== undefined
        ? row[colMap.date]
        : colMap.dateTime !== undefined
          ? row[colMap.dateTime]
          : null;

    const rawTime =
      colMap.time !== undefined
        ? row[colMap.time]
        : null;

    const dt = parseExcelDateTime(rawDate, rawTime);

    if (!dt) continue;

    const areaName =
      colMap.areaName !== undefined
        ? String(row[colMap.areaName] ?? "").trim()
        : "";

    const deviceName =
      colMap.deviceName !== undefined
        ? String(row[colMap.deviceName] ?? "").trim()
        : "";

    const rawState =
      colMap.punchState !== undefined
        ? row[colMap.punchState]
        : "";

    const state = parsePunchState(rawState);

    rawRecords.push({
      empKey: empId || firstName,
      empId,
      firstName,
      dt,
      ymd: formatDateYMD(dt),
      sec: getSecondsOfDay(dt),
      areaName,
      deviceName,
      state
    });
  }

  if (rawRecords.length === 0) {
    return {
      rows: [],
      stats: {
        rawPunches: 0,
        totalDays: 0,
        missingCount: 0,
        shiftedNightCount: 0
      },
      error:
        "تم العثور على الأعمدة ولكن لم يتم قراءة أي تواريخ أو أوقات صالحة."
    };
  }

  /*
    تجميع البصمات حسب الموظف
  */
  const byEmp = new Map();

  for (const rec of rawRecords) {
    if (!byEmp.has(rec.empKey)) {
      byEmp.set(rec.empKey, []);
    }

    byEmp.get(rec.empKey).push(rec);
  }

  const finalOutput = [];
  let shiftedNightCount = 0;

  for (const [empKey, empPunches] of byEmp.entries()) {
    empPunches.sort(
      (a, b) => a.dt.getTime() - b.dt.getTime()
    );

    /*
      إزالة البصمات المكررة خلال أقل من 90 ثانية
      لنفس الجهاز.
    */
    const cleanPunches = [];

    for (const p of empPunches) {
      const prev =
        cleanPunches[cleanPunches.length - 1];

      if (
        prev &&
        Math.abs(p.dt.getTime() - prev.dt.getTime()) <
          90 * 1000 &&
        prev.deviceName === p.deviceName
      ) {
        continue;
      }

      cleanPunches.push(p);
    }

    /*
      تجميع البصمات حسب التاريخ الأصلي
    */
    const dayBuckets = new Map();

    for (const p of cleanPunches) {
      if (!dayBuckets.has(p.ymd)) {
        dayBuckets.set(p.ymd, []);
      }

      dayBuckets.get(p.ymd).push(p);
    }

    const sortedDays =
      Array.from(dayBuckets.keys()).sort();

    const assignedDays = new Map();

    function ensureDay(ymd, sample) {
      if (!assignedDays.has(ymd)) {
        assignedDays.set(ymd, {
          empId: sample.empId,
          firstName: sample.firstName,
          date: ymd,
          areaName: sample.areaName,
          deviceName: sample.deviceName,
          punches: []
        });
      }

      const obj = assignedDays.get(ymd);

      if (!obj.firstName && sample.firstName) {
        obj.firstName = sample.firstName;
      }

      if (!obj.areaName && sample.areaName) {
        obj.areaName = sample.areaName;
      }

      if (!obj.deviceName && sample.deviceName) {
        obj.deviceName = sample.deviceName;
      }

      return obj;
    }

    /*
      معالجة كل يوم على حدة
    */
    for (const ymd of sortedDays) {
      const punches = dayBuckets.get(ymd);
      const firstSample = punches[0];

      /*
        مهم جداً:
        إذا كان الفرع fixed يتم الاحتفاظ بكل البصمات
        في تاريخها الأصلي دون أي ترحيل.
      */
      const shiftType = getBranchShiftType(
        firstSample.deviceName,
        firstSample.areaName
      );

      if (shiftType === "fixed") {
        const dayObj = ensureDay(ymd, firstSample);

        for (const p of punches) {
          dayObj.punches.push(p);
        }

        continue;
      }

      /*
        من هنا تبدأ قواعد الشفت المتغير فقط
      */
      const branchStartSec = getBranchStartSeconds(
        firstSample.deviceName,
        firstSample.areaName
      );

      const earliestShiftEntrySec = Math.max(
        3 * 3600,
        branchStartSec - 45 * 60
      );

      const noonSec = 12 * 3600;

      const preShiftPunches = punches.filter(
        p => p.sec < earliestShiftEntrySec
      );

      const onOrAfterShiftPunches = punches.filter(
        p => p.sec >= earliestShiftEntrySec
      );

      /*
        الحالة الأولى:
        كل بصمات اليوم قبل بداية الشفت.
      */
      if (
        onOrAfterShiftPunches.length === 0 &&
        preShiftPunches.length > 0
      ) {
        if (preShiftPunches.length === 1) {
          const prevYmd = addDaysToYMD(ymd, -1);

          const prevDayObj = ensureDay(
            prevYmd,
            preShiftPunches[0]
          );

          prevDayObj.punches.push({
            ...preShiftPunches[0],
            forcedRole: "OUT"
          });

          shiftedNightCount++;
        } else {
          const prevYmd = addDaysToYMD(ymd, -1);
          const prevDay = assignedDays.get(prevYmd);

          const prevNeedsExit =
            prevDay &&
            prevDay.punches.length > 0 &&
            !prevDay.punches.some(
              x => x.forcedRole === "OUT"
            );

          if (
            prevNeedsExit &&
            preShiftPunches.length >= 2
          ) {
            const p0 = preShiftPunches[0];

            prevDay.punches.push({
              ...p0,
              forcedRole: "OUT"
            });

            shiftedNightCount++;

            for (
              let i = 1;
              i < preShiftPunches.length;
              i++
            ) {
              ensureDay(
                ymd,
                preShiftPunches[i]
              ).punches.push(preShiftPunches[i]);
            }
          } else {
            for (const p of preShiftPunches) {
              ensureDay(ymd, p).punches.push(p);
            }
          }
        }

        continue;
      }

      /*
        الحالة الثانية:
        توجد بصمات قبل بداية الشفت
        وبصمات أخرى بعد بداية الشفت.
      */
      if (
        preShiftPunches.length > 0 &&
        onOrAfterShiftPunches.length > 0
      ) {
        const firstAfter = onOrAfterShiftPunches[0];

        if (
          preShiftPunches.length === 1 &&
          firstAfter.sec < noonSec
        ) {
          if (onOrAfterShiftPunches.length >= 2) {
            const prevYmd = addDaysToYMD(ymd, -1);

            const prevDayObj = ensureDay(
              prevYmd,
              preShiftPunches[0]
            );

            prevDayObj.punches.push({
              ...preShiftPunches[0],
              forcedRole: "OUT"
            });

            shiftedNightCount++;

            for (const p of onOrAfterShiftPunches) {
              ensureDay(ymd, p).punches.push(p);
            }
          } else {
            const dayObj = ensureDay(
              ymd,
              preShiftPunches[0]
            );

            dayObj.punches.push({
              ...preShiftPunches[0],
              forcedRole: "IN"
            });

            dayObj.punches.push({
              ...firstAfter,
              forcedRole: "OUT"
            });
          }
        } else if (
          preShiftPunches.length === 1 &&
          firstAfter.sec >= noonSec
        ) {
          const prevYmd = addDaysToYMD(ymd, -1);

          const prevDayObj = ensureDay(
            prevYmd,
            preShiftPunches[0]
          );

          prevDayObj.punches.push({
            ...preShiftPunches[0],
            forcedRole: "OUT"
          });

          shiftedNightCount++;

          for (const p of onOrAfterShiftPunches) {
            ensureDay(ymd, p).punches.push(p);
          }
        } else {
          for (const p of punches) {
            ensureDay(ymd, p).punches.push(p);
          }
        }

        continue;
      }

      /*
        الحالة الثالثة:
        كل البصمات في أو بعد بداية الشفت.
      */
      for (const p of onOrAfterShiftPunches) {
        ensureDay(ymd, p).punches.push(p);
      }
    }

    /*
      استخراج الدخول والخروج النهائي
    */
    const finalDaysList =
      Array.from(assignedDays.keys()).sort();

    for (const ymd of finalDaysList) {
      const day = assignedDays.get(ymd);

      const pts = day.punches.sort(
        (a, b) => a.dt.getTime() - b.dt.getTime()
      );

      if (pts.length === 0) continue;

      let entryDt = null;
      let exitDt = null;
      let entryDevice = day.deviceName;

      /*
        حالة البصمة الواحدة
      */
      if (pts.length === 1) {
        const p = pts[0];

        entryDevice = p.deviceName || day.deviceName;

        if (p.forcedRole === "OUT") {
          entryDt = null;
          exitDt = p.dt;
        } else if (p.forcedRole === "IN") {
          entryDt = p.dt;
          exitDt = null;
        } else {
          /*
            fixed:
            البصمة الوحيدة تعتبر دخولاً،
            ولا يتم ترحيلها بسبب توقيتها.
          */
          const currentShiftType = getBranchShiftType(
            day.deviceName,
            day.areaName
          );

          if (currentShiftType === "fixed") {
            entryDt = p.dt;
            exitDt = null;
          } else {
            const branchStartSec = getBranchStartSeconds(
              day.deviceName,
              day.areaName
            );

            const earliestShiftEntrySec = Math.max(
              3 * 3600,
              branchStartSec - 45 * 60
            );

            if (p.sec < earliestShiftEntrySec) {
              entryDt = null;
              exitDt = p.dt;
            } else {
              entryDt = p.dt;
              exitDt = null;
            }
          }
        }
      } else {
        /*
          أكثر من بصمة:
          أول بصمة دخول وآخر بصمة خروج.
        */
        const firstP = pts[0];
        const lastP = pts[pts.length - 1];

        entryDt = firstP.dt;
        exitDt = lastP.dt;

        entryDevice =
          firstP.deviceName ||
          lastP.deviceName ||
          day.deviceName;
      }

      finalOutput.push({
        employeeId: day.empId,
        firstName: day.firstName,
        date: day.date,
        areaName: day.areaName,
        deviceName: entryDevice,
        entry: entryDt
          ? formatTime12Hour(entryDt)
          : "",
        exit: exitDt
          ? formatTime12Hour(exitDt)
          : "",
        isMissing: !entryDt || !exitDt
      });
    }
  }

  /*
    ترتيب النتائج حسب التاريخ ثم كود الموظف
  */
  finalOutput.sort((a, b) => {
    if (a.date !== b.date) {
      return a.date.localeCompare(b.date);
    }

    return String(a.employeeId).localeCompare(
      String(b.employeeId),
      undefined,
      { numeric: true }
    );
  });

  const missingCount = finalOutput.filter(
    r => r.isMissing
  ).length;

  return {
    rows: finalOutput,

    stats: {
      rawPunches: rawRecords.length,
      totalDays: finalOutput.length,
      missingCount,
      shiftedNightCount
    },

    error: null
  };
}