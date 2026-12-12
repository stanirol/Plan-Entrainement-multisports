/* Export iCalendar local, sans accès réseau. Utilise les séances déjà calculées par plan.js. */
(function (root) {
  "use strict";

  const pad = n => String(n).padStart(2, "0");
  const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const datePart = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const escapeText = value => String(value ?? "")
    .replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/,/g, "\\,").replace(/;/g, "\\;");

  function foldLine(line) {
    const chunks = [];
    let chunk = "", bytes = 0, limit = 75;
    for (const char of line) {
      const size = BufferOrTextEncoderLength(char);
      if (bytes + size > limit && chunk) {
        chunks.push(chunk);
        chunk = " "; bytes = 1; limit = 75;
      }
      chunk += char; bytes += size;
    }
    chunks.push(chunk);
    return chunks.join("\r\n");
  }

  function BufferOrTextEncoderLength(value) {
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(value).length;
    return unescape(encodeURIComponent(value)).length;
  }

  function localDateTime(date, hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    return `${datePart(date)}T${pad(h)}${pad(m)}00`;
  }

  function durationText(seconds) {
    let total = Math.max(60, Math.round(Number(seconds) || 0));
    const h = Math.floor(total / 3600); total %= 3600;
    const m = Math.floor(total / 60); const s = total % 60;
    return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s ? `${s}S` : ""}`;
  }

  function alarmTrigger(choice, hhmm) {
    if (choice === "30m") return "-PT30M";
    if (choice === "1h") return "-PT1H";
    if (choice !== "veille20") return "PT0S";
    const [hour, minute] = hhmm.split(":").map(Number);
    // Intervalle mural entre 20 h la veille et l'heure de début, indépendamment du DST.
    let minutes = 24 * 60 + hour * 60 + minute - 20 * 60;
    const days = Math.floor(minutes / (24 * 60)); minutes %= 24 * 60;
    const h = Math.floor(minutes / 60), m = minutes % 60;
    const datePart = days ? `${days}D` : "";
    const timePart = `${h ? `${h}H` : ""}${m ? `${m}M` : ""}`;
    // RFC 5545 interdit un composant T vide (ex. P1DT); omettre aussi P0D.
    return `-${datePart ? `P${datePart}${timePart ? `T${timePart}` : ""}` : `PT${timePart}`}`;
  }

  function statusFor(jour, journal, dateString) {
    const keys = Object.keys(journal || {}).filter(k => k.startsWith(`${dateString}|`));
    const exact = keys.find(k => k === jour.cle);
    return (exact && journal[exact]) || (keys.map(k => journal[k]).find(v => v && (v.fait || v.manquee))) || {};
  }

  function buildICalendar(plan, journal, options, now) {
    options = options || {};
    const time = /^([01]\d|2[0-3]):[0-5]\d$/.test(options.time || "") ? options.time : "09:00";
    const alarm = ["at", "30m", "1h", "veille20"].includes(options.alarm) ? options.alarm : "at";
    const reference = now instanceof Date ? new Date(now) : new Date();
    const referenceHour = reference.getHours(), referenceMinute = reference.getMinutes();
    reference.setHours(0, 0, 0, 0);
    const period = ["full", "current", "current-next"].includes(options.period) ? options.period : "full";
    const weekStart = new Date(reference);
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    const lastIncluded = period === "full" ? null : new Date(weekStart);
    if (lastIncluded) {
      lastIncluded.setDate(lastIncluded.getDate() + (period === "current" ? 6 : 13));
      lastIncluded.setHours(23, 59, 59, 999);
    }
    const dates = [];
    for (const semaine of plan || []) for (const jour of semaine.jours || []) {
      const date = jour.date instanceof Date ? jour.date : new Date(`${jour.date}T12:00:00`);
      const key = dateKey(date);
      if (date < reference || jour.type === "repos" || (lastIncluded && date > lastIncluded)) continue;
      if (key === dateKey(reference)) {
        const [hour, minute] = time.split(":").map(Number);
        if (hour < referenceHour || (hour === referenceHour && minute <= referenceMinute)) continue;
      }
      const status = statusFor(jour, journal, key);
      // Une séance déjà réalisée ou non réalisée ne constitue pas un rendez-vous à venir.
      // Les séances reportées apparaissent sur leur nouveau créneau calculé par le plan.
      if (status.fait === true || (status.manquee === true && !jour.reportee)) continue;
      dates.push({ jour, date, key, status });
    }
    dates.sort((a, b) => a.date - b.date);
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Multisport//Plan d'entraînement//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Multisport – Plan d'entraînement"];
    for (const { jour, date, key, status } of dates) {
      const types = (typeof TYPES !== "undefined" && TYPES) || (typeof require === "function" ? require("./plan.js").TYPES : {});
      const meta = types[jour.type] || { nom: jour.type, desc: "", effort: "" };
      const seconds = (jour.exos || []).reduce((sum, exo) => sum + (Number(exo.duree) || 0), 0);
      const startDate = new Date(date); startDate.setHours(12, 0, 0, 0);
      const [startH, startM] = time.split(":").map(Number);
      startDate.setHours(startH, startM, 0, 0);
      const estimatedSeconds = seconds > 0 ? Math.max(60, Math.round(seconds)) : 3600;
      const endDate = new Date(startDate.getTime() + estimatedSeconds * 1000);
      const endTime = `${pad(endDate.getHours())}:${pad(endDate.getMinutes())}`;
      const description = [
        meta.desc ? `Séance : ${meta.desc}` : "Séance d'entraînement",
        meta.effort ? `Effort : ${meta.effort}` : "",
        `Durée ${seconds > 0 ? "estimée par le plan" : "indicative (1 h, durée non estimée par le plan)"} : ${Math.max(1, Math.round(estimatedSeconds / 60))} min`,
        (jour.exos || []).length ? "Exercices / étapes :" : "",
        ...(jour.exos || []).map(exo => `• ${exo.nom}${Number(exo.duree) > 0 ? ` (${Math.max(1, Math.round(exo.duree / 60))} min)` : ""}`),
        jour.dplus > 0 ? `Dénivelé positif prévu : ${jour.dplus} m` : "",
        jour.reportee || status.reportee ? "Séance reportée sur ce créneau." : "",
        status.raison ? `Note : ${status.raison}` : ""
      ].filter(Boolean).join("\n");
      lines.push("BEGIN:VEVENT");
      lines.push(`UID:${key}@plan-entrainement.local`);
      lines.push(`DTSTAMP:${stamp}`);
      lines.push("SEQUENCE:0");
      lines.push(`DTSTART:${localDateTime(date, time)}`);
      lines.push(`DTEND:${localDateTime(endDate, endTime)}`);
      lines.push(`SUMMARY:${escapeText(`${meta.nom} · ${jour.jour || "Séance"}`)}`);
      lines.push(`DESCRIPTION:${escapeText(description)}`);
      if (jour.reportee || status.reportee) lines.push("STATUS:CONFIRMED");
      lines.push("BEGIN:VALARM", `TRIGGER:${alarmTrigger(alarm, time)}`, "ACTION:DISPLAY", `DESCRIPTION:${escapeText(`Rappel : ${meta.nom}`)}`, "END:VALARM");
      lines.push("END:VEVENT");
    }
    lines.push("END:VCALENDAR");
    return lines.map(foldLine).join("\r\n") + "\r\n";
  }

  const api = { buildICalendar, escapeText, foldLine, alarmTrigger };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CalendarExport = api;
})(typeof window !== "undefined" ? window : globalThis);
