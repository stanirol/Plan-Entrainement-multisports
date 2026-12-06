"use strict";

const zlib = require("node:zlib");
const MAX_ICS_BYTES = 100_000;
const MAX_ENCODED_LENGTH = Math.ceil(MAX_ICS_BYTES * 4 / 3) + 8;
const BAD_REQUEST = { statusCode: 400, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }, body: "Paramètre de calendrier invalide." };

function handler(event) {
  if (event.httpMethod && event.httpMethod !== "GET") {
    return { statusCode: 405, headers: { "content-type": "text/plain; charset=utf-8", allow: "GET", "cache-control": "no-store" }, body: "Méthode non autorisée." };
  }
  const encoded = (event.queryStringParameters || {}).data;
  if (typeof encoded !== "string" || encoded.length < 2 || encoded.length > MAX_ENCODED_LENGTH || !/^[gr][A-Za-z0-9_-]+$/.test(encoded)) return BAD_REQUEST;
  try {
    const type = encoded[0];
    const payload = encoded.slice(1);
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const compressed = Buffer.from(base64, "base64");
    if (compressed.toString("base64url") !== payload) return BAD_REQUEST;
    let bytes;
    if (type === "g") bytes = zlib.gunzipSync(compressed, { maxOutputLength: MAX_ICS_BYTES });
    else bytes = compressed;
    if (bytes.length > MAX_ICS_BYTES) return BAD_REQUEST;
    const ics = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!ics.startsWith("BEGIN:VCALENDAR\r\n") || !ics.endsWith("END:VCALENDAR\r\n") || !/\r\nVERSION:2\.0\r\n/.test(ics)) return BAD_REQUEST;
    return {
      statusCode: 200,
      headers: {
        "content-type": "text/calendar; charset=utf-8",
        "content-disposition": 'inline; filename="mes-seances.ics"',
        "cache-control": "no-store, max-age=0",
        "x-content-type-options": "nosniff"
      },
      body: ics
    };
  } catch {
    return BAD_REQUEST;
  }
}

exports.handler = handler;
