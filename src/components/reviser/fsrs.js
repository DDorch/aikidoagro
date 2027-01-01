// Emballage minimal de ts-fsrs pour la révision du club.
// Notation validée (carte #1, ticket #3) : quatre boutons mappés en FSRS 1-4.
import { FSRS, createEmptyCard, Rating } from 'ts-fsrs';

const moteur = new FSRS();

export const NOTES = [
  { note: Rating.Again, label: 'À refaire', aide: "La vidéo ne correspondait pas à ce que j'avais en tête." },
  { note: Rating.Hard, label: 'Difficile', aide: 'Correspondance approximate, rappel laborieux.' },
  { note: Rating.Good, label: 'Correct', aide: "La vidéo correspondait à ce que j'avais en tête." },
  { note: Rating.Easy, label: 'Facile', aide: 'Correspondance immédiate et nette.' },
];

export function carteVierge() {
  return createEmptyCard();
}

// Note une carte et retourne { card, log } pour la note choisie (1..4).
export function noter(carte, note, maintenant = new Date()) {
  // Garde-fou (issue #72) : une `last_review` postérieure à `maintenant` — horloge
  // système qui a reculé entre deux sessions (correction NTP…) — fait lever
  // « Invalid delta_t » par ts-fsrs (il compare des jours entiers UTC) ; la
  // notation mourait en silence. On rogne à `maintenant` : la mémoire
  // (stability/difficulty) est préservée — décision Q3 « jamais réinitialiser » —
  // et delta_t redevient ≥ 0.
  if (carte.last_review instanceof Date && carte.last_review > maintenant) {
    carte = { ...carte, last_review: maintenant };
  }
  const resultats = moteur.repeat(carte, maintenant);
  return resultats[note];
}

export function estDue(carte, maintenant = new Date()) {
  return new Date(carte.due) <= maintenant;
}

// Sérialisation : les Dates redeviennent des chaînes ISO pour l'IndexedDB.
export function serialiser(carte) {
  return {
    due: carte.due instanceof Date ? carte.due.toISOString() : carte.due,
    stability: carte.stability,
    difficulty: carte.difficulty,
    scheduled_days: carte.scheduled_days ?? 0,
    learning_steps: carte.learning_steps ?? 0,
    reps: carte.reps ?? 0,
    lapses: carte.lapses ?? 0,
    state: carte.state ?? 0,
    last_review: carte.last_review
      ? carte.last_review instanceof Date
        ? carte.last_review.toISOString()
        : carte.last_review
      : null,
  };
}

export function deserialiser(obj) {
  if (!obj) return null;
  return {
    due: new Date(obj.due),
    stability: obj.stability ?? 0,
    difficulty: obj.difficulty ?? 0,
    scheduled_days: obj.scheduled_days ?? 0,
    learning_steps: obj.learning_steps ?? 0,
    reps: obj.reps ?? 0,
    lapses: obj.lapses ?? 0,
    state: obj.state ?? 0,
    last_review: obj.last_review ? new Date(obj.last_review) : undefined,
  };
}