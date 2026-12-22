"use strict";

const zlib = require("node:zlib");
const MAX_ICS_BYTES = 100_000;
const MAX_ENCODED_LENGTH = Math.ceil(MAX_ICS_BYTES * 4 / 3) + 8;
const BAD_REQUEST = { statusCode: 400, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }, body: "Paramètre de calendrier invalide." };

function handler(event) {
  const proto = String(event.headers?.["x-forwarded-proto"] || event.headers?.["X-Forwarded-Proto"] || "https").split(",")[0].trim().toLowerCase();
  if (proto !== "https") return { statusCode: 400, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }, body: "HTTPS requis." };
  if (event.httpMethod && event.httpMethod !== "GET") {
    return { statusCode: 405, headers: { "content-type": "text/plain; charset=utf-8", allow: "GET", "cache-control": "no-store" }, body: "Méthode non autorisée." };
  }
  const params = event.queryStringParameters || {};
  if (Object.prototype.hasOwnProperty.call(params, "data")) return { statusCode: 410, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }, body: "Les liens de calendrier contenant des données sont désactivés. Utilisez l’export local .ics." };
  // Aucun magasin de jetons opaques n’est configuré; ne jamais accepter un payload dans l’URL.
  return { statusCode: 503, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }, body: "Abonnement calendrier indisponible. Utilisez l’export local .ics." };
}

exports.handler = handler;
