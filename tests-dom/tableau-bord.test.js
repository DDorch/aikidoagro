// Tableau de bord de l'état de révision + reset (spécification issue #67,
// carte #60) : rendu du panneau sur la sélection courante, recalcul en direct
// aux changements de filtre, base neuve, et déroulé complet du reset —
// gating du mot, effacement IndexedDB (signalements conservés), message,
// tableau de bord neuf.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ReviserApp from '../src/components/reviser/ReviserApp.vue';
import { data, selectionRevision } from '../src/lib/ref.js';
import {
  saverEtat,
  saverCompteur,
  ajouterSignalement,
  chargerTout,
} from '../src/components/reviser/stockage.js';

let wrapper = null;

async function monter(url) {
  window.history.replaceState({}, '', url);
  wrapper = mount(ReviserApp, { attachTo: document.body });
  await vi.waitFor(
    () => {
      if (wrapper.text().includes('Chargement…')) throw new Error('encore en chargement');
    },
    { timeout: 5000 },
  );
  return wrapper;
}

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
  // Mémorisation du filtre (2027-01-02) : l'arrivée en mode ciblé (?prog=…)
  // mémorise la sélection et la visite nu suivant la restaurerait — chaque
  // test part d'une mémoire vierge.
  localStorage.clear();
});

const totalCartes = data.mouvements.filter((m) => m.videos.length > 0).length;

function panneauDe(w) {
  return w.find('section[aria-labelledby="titre-tableau-bord"]');
}

describe('tableau de bord de l\'état de révision (issue #67)', () => {
  it('mode quotidien, base neuve : grand nombre, zéros, trait vacant', async () => {
    const w = await monter('/aikidoagro/reviser/');
    const panneau = panneauDe(w);
    expect(panneau.exists(), 'panneau rendu').toBe(true);
    const texte = panneau.text();
    expect(texte).toContain("à réviser aujourd'hui");
    expect(texte).toContain(`${totalCartes} carte`);
    expect(texte).toContain(`${totalCartes} nouvelles`, 'base neuve : tout est nouvelle');
    expect(texte).toContain('0 en apprentissage');
    expect(texte).toContain('0 en rappel');
    expect(texte).toContain('0 révision au total');
    expect(texte).toContain('dernière révision : —');
  });

  it('sélection ciblée : les chiffres ne portent que sur la sélection', async () => {
    const { cibles } = selectionRevision(data, { prog: ['ffaaa-5eme-kyu'] });
    expect(cibles.length).toBeLessThan(totalCartes);
    const w = await monter('/aikidoagro/reviser/?prog=ffaaa-5eme-kyu');
    const texte = panneauDe(w).text();
    expect(texte).toContain(`${cibles.length} carte`);
    expect(texte).not.toContain(`${totalCartes} carte`);
  });

  it('recalcul en direct : cocher un filtre restreint le panneau', async () => {
    const w = await monter('/aikidoagro/reviser/');
    // Avant : toute la base.
    expect(panneauDe(w).text()).toContain(`${totalCartes} carte`);
    // Déplier le bloc de filtres et cocher la première valeur (progressions).
    const bouton = w.find('button[aria-expanded]');
    await bouton.trigger('click');
    const cases = w.findAll('input[type="checkbox"]');
    await cases[0].setValue(true);
    await flushPromises();
    // L'URL porte la sélection ; le panneau suit, en direct.
    const prog = new URL(window.location.href).searchParams.get('prog');
    expect(prog, 'la case cochée fonde une sélection prog').toBeTruthy();
    const { cibles } = selectionRevision(data, { prog: [prog] });
    const texte = panneauDe(w).text();
    expect(texte).toContain(`${cibles.length} carte`);
    expect(texte).not.toContain(`${totalCartes} carte`);
  });
});

describe('reset de la base de révision (issue #67)', () => {
  async function semeEtMonter() {
    const m = data.mouvements.find((mm) => mm.videos.length > 0);
    await saverEtat(m.id, {
      due: '2026-12-31T00:00:00Z',
      stability: 5,
      difficulty: 5,
      state: 2,
      reps: 3,
      lapses: 0,
      scheduled_days: 1,
      learning_steps: 0,
      last_review: '2026-12-30T10:00:00Z',
    });
    await saverCompteur(m.id, { revues: 7, notes: { 1: 0, 2: 0, 3: 4, 4: 3 }, reveues: 0 });
    await ajouterSignalement({ message: 'essai', urlVideo: 'https://example.org/video' });
    return monter('/aikidoagro/reviser/');
  }

  it('avertissement global visible dans « Mes données »', async () => {
    const w = await monter('/aikidoagro/reviser/');
    const donnees = w.find('#titre-donnees').element.parentElement;
    expect(donnees.textContent).toContain('toutes sélections confondues');
    expect(donnees.textContent).toContain('irréversible');
    const bouton = w
      .findAll('button')
      .find((b) => b.text() === 'Réinitialiser la base de révision');
    expect(bouton, 'bouton de reset présent').toBeTruthy();
  });

  it('déroulé complet : gating du mot, effacement, message, signalements conservés', async () => {
    const w = await semeEtMonter();
    // La mémoire semée apparaît au tableau de bord.
    expect(panneauDe(w).text()).toContain('7 révisions au total');
    expect(panneauDe(w).text()).toContain('1 en rappel');
    expect(panneauDe(w).text()).toContain('30 décembre 2026');
    // Ouvrir le panneau de confirmation.
    const boutonReset = w
      .findAll('button')
      .find((b) => b.text() === 'Réinitialiser la base de révision');
    await boutonReset.trigger('click');
    await flushPromises();
    const champ = w.find('#mot-reset');
    expect(champ.exists(), 'panneau de confirmation ouvert').toBe(true);
    expect(w.text()).toContain("Exporter d'abord (JSON)");
    const effacer = () =>
      w.findAll('button').find((b) => b.text() === 'Effacer définitivement');
    // Mot vide ou incorrect : bouton désactivé.
    expect(effacer().attributes('disabled')).toBeDefined();
    await champ.setValue('pas-le-mot');
    expect(effacer().attributes('disabled'), 'mot incorrect : toujours désactivé').toBeDefined();
    // Mot correct (casse libre, espaces trimés) : activé.
    await champ.setValue(' reinitialiser ');
    expect(effacer().attributes('disabled')).toBeUndefined();
    // Effacement.
    await effacer().trigger('click');
    await vi.waitFor(
      () => {
        if (!w.text().includes('Base de révision réinitialisée.')) {
          throw new Error('message absent');
        }
      },
      { timeout: 5000 },
    );
    expect(w.text()).toContain('Base de révision réinitialisée.');
    // Le panneau de confirmation s'est refermé.
    expect(w.find('#mot-reset').exists()).toBe(false);
    // Tableau de bord neuf, en direct.
    const texte = panneauDe(w).text();
    expect(texte).toContain(`${totalCartes} nouvelles`);
    expect(texte).toContain('0 révision au total');
    expect(texte).toContain('dernière révision : —');
    // IndexedDB : etats et compteurs vidés, signalements conservés.
    const tout = await chargerTout();
    expect(tout.etats, 'magasin etats vidé').toHaveLength(0);
    expect(tout.compteurs, 'magasin compteurs vidé').toHaveLength(0);
    expect(tout.signalements, 'signalements conservés').toHaveLength(1);
  });
});
