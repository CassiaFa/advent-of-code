// Pixel, le lutin développeur : un sprite animé image par image, avec une bulle.
// Les planches viennent de resources/Pixel_sprites (une image par case, côte à côte).
// Tous les sprites ont les pieds à 4 px du bas de leur case : on les aligne donc par le bas.

const ANIMS = {
  repos: { n: 6, h: 32, d: [300, 300, 300, 300, 400, 120] },
  coucou: { n: 5, h: 32, d: [180, 180, 180, 180, 250] },
  sauter: { n: 8, h: 40, d: [200, 120, 90, 110, 110, 90, 140, 250] },
  tourner: { n: 8, h: 32, d: [175, 175, 175, 175, 175, 175, 175, 175] },
  danser: { n: 4, h: 32, d: [350, 350, 350, 350] },
  cafe: { n: 6, h: 32, d: [1200, 400, 600, 600, 400, 1600] },
  marcher_face: { n: 4, h: 32, d: [140, 140, 140, 140] },
  marcher_profil: { n: 8, h: 32, d: [100, 100, 100, 100, 100, 100, 100, 100] },
  dodo_lit: { n: 2, h: 20, d: [1400, 1400] },
  perplexe: { n: 6, h: 32, d: [220, 220, 220, 220, 160, 220] },
  // L'image 1 lève le bras ; la boucle reprend à l'image 2.
  montrer_droite: { n: 5, h: 32, d: [150, 250, 250, 250, 250], boucle: 1 },
  montrer_gauche: { n: 5, h: 32, d: [150, 250, 250, 250, 250], boucle: 1 },
  ordinateur_face: { n: 12, h: 32, d: [130, 130, 130, 130, 130, 130, 130, 130, 300, 300, 500, 500] },
};
const LARGEUR = 32;
const DOSSIER = "assets/pixel/";
const moinsDeMouvement = window.matchMedia("(prefers-reduced-motion: reduce)");

// Précharge les planches une fois (≈ 14 Ko en tout) pour éviter un clignotement au premier changement.
let precharge = false;
function precharger() {
  if (precharge) return;
  precharge = true;
  for (const nom of Object.keys(ANIMS)) new Image().src = `${DOSSIER}${nom}.png`;
}

const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];

/**
 * Crée un Pixel. `echelle` : facteur entier (2, 3…) pour garder des pixels nets.
 * Renvoie { el, jouer, dire, taire }. Le sprite s'arrête de lui-même quand il quitte la page.
 */
export function creerPixel({ echelle = 3, classe = "", bulle = "droite" } = {}) {
  precharger();
  const el = document.createElement("div");
  el.className = `pixel pixel--bulle-${bulle} ${classe}`.trim();
  if (echelle) el.style.setProperty("--s", echelle);
  el.innerHTML = `
    <button type="button" class="pixel__btn" aria-label="Pixel, le lutin développeur. Clique pour qu'il te parle.">
      <span class="pixel__sprite"></span>
    </button>
    <p class="pixel__bulle" aria-live="polite" hidden></p>`;
  const sprite = el.querySelector(".pixel__sprite");
  const texte = el.querySelector(".pixel__bulle");

  let minuteur = null;
  let minuteurBulle = null;
  let courante = null;

  const poser = (nom, i) => {
    const a = ANIMS[nom];
    if (courante !== nom) {
      sprite.style.backgroundImage = `url(${DOSSIER}${nom}.png)`;
      sprite.style.setProperty("--fh", a.h);
      sprite.style.setProperty("--n", a.n);
      courante = nom;
    }
    sprite.style.setProperty("--i", i);
  };

  /**
   * Joue une animation. `boucle` : la répète ; sinon `puis` (nom d'animation ou fonction) prend le relais.
   * Avec prefers-reduced-motion, Pixel garde une seule image : pas d'animation, mais la pose change.
   */
  function jouer(nom, { boucle = false, puis = "repos", fois = 1 } = {}) {
    const a = ANIMS[nom];
    if (!a) return;
    clearTimeout(minuteur);
    if (moinsDeMouvement.matches) {
      poser(nom, a.boucle ?? 0);
      return;
    }
    let i = 0;
    let tour = 1;
    const suivante = () => {
      poser(nom, i);
      minuteur = setTimeout(() => {
        i++;
        if (i < a.n) return suivante();
        if (boucle || tour < fois) {
          tour++;
          i = a.boucle ?? 0;
          return suivante();
        }
        if (typeof puis === "function") puis();
        else if (puis) jouer(puis, { boucle: true });
      }, a.d[i]);
    };
    suivante();
  }

  // `html` : seulement pour du texte déjà échappé (les indices passent par inline() dans app.js).
  function dire(message, duree = 5000, { html = false } = {}) {
    clearTimeout(minuteurBulle);
    if (html) texte.innerHTML = message;
    else texte.textContent = message;
    texte.hidden = false;
    if (duree) minuteurBulle = setTimeout(taire, duree);
  }
  function taire() {
    clearTimeout(minuteurBulle);
    texte.hidden = true;
  }

  // Arrête tout si le sprite disparaît de la page (changement de vue), une fois qu'il y a été inséré.
  let insere = false;
  const veille = setInterval(() => {
    if (el.isConnected) insere = true;
    else if (insere) {
      clearTimeout(minuteur);
      clearTimeout(minuteurBulle);
      clearInterval(veille);
    }
  }, 2000);

  // Occupé : une animation autre que le repos tourne, ou il est en train de parler.
  const occupe = () => courante !== "repos" || !texte.hidden;
  const anim = () => courante;

  return { el, bouton: el.querySelector(".pixel__btn"), jouer, dire, taire, occupe, anim };
}

export { auHasard };
