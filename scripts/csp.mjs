// Écrit l'en-tête Content-Security-Policy de l'image Docker (directive nginx `add_header`).
// Les scripts en ligne de web/index.html sont autorisés par leur empreinte SHA-256,
// calculée ici à chaque construction : modifier ces scripts ne casse donc pas la page.
//
// Ce que la politique permet, et pourquoi :
// - 'unsafe-eval' : le juge JavaScript compile le code du joueur avec `new Function` (dans le Worker) ;
// - 'wasm-unsafe-eval' et cdn.jsdelivr.net : Pyodide (Python dans le navigateur) ;
// - fonts.googleapis.com / fonts.gstatic.com : les polices ;
// - 'unsafe-inline' pour les styles : l'interface pose des styles en ligne (positions, couleurs).
// connect-src limité à l'origine et au CDN de Pyodide : le code du joueur ne peut rien envoyer ailleurs.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { RACINE } from "./lib.mjs";

const html = readFileSync(join(RACINE, "web", "index.html"), "utf8");
const empreintes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
  (m) => `'sha256-${createHash("sha256").update(m[1], "utf8").digest("base64")}'`
);

const CDN = "https://cdn.jsdelivr.net";
const politique = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval' ${CDN} ${empreintes.join(" ")}`.trim(),
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  `connect-src 'self' ${CDN}`,
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const sortie = process.argv[2];
const ligne = `add_header Content-Security-Policy "${politique}" always;\n`;
if (sortie) writeFileSync(sortie, ligne);
else process.stdout.write(ligne);
