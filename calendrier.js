"use strict";

function handler(event) {
  if (event.httpMethod && event.httpMethod !== "GET") return { statusCode: 405, headers: { "content-type": "text/plain; charset=utf-8", allow: "GET", "cache-control": "no-store" }, body: "Méthode non autorisée." };
  const params = event.queryStringParameters || {};
  if (Object.prototype.hasOwnProperty.call(params, "data")) return { statusCode: 410, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }, body: "Les calendriers contenant des données dans l’URL ne sont plus pris en charge. Utilisez le fichier .ics local." };
  return { statusCode: 503, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }, body: "Abonnement indisponible : aucun stockage de jetons configuré." };
}
exports.handler = handler;
