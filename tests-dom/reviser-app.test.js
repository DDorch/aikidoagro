// Boucle de retour DOM pour les symptômes rapportés par le mainteneur sur la
// page /reviser/ (revue du conteneur #35, 2026-12-30 et 2026-12-30 bis) :
//   (a) /reviser/ nu doit contenir un bloc « Filtrer la révision » replié,
//       avec un bouton fold/unfold classique ;
//   (b) l'arrivée depuis une page de liste (?prog=…) doit faire apparaître le
//       filtre en mode replié, dépliable par le même bouton ;
//   (c) le bouton « Réviser les N mouvements » démarre la session, le bloc se
//       replie au lancement et se rouvre pendant la session.
import 'fake-indexeddb/auto';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ReviserApp from '../src/components/reviser/ReviserApp.vue';
import { data, titreMouvement, selectionRevision } from '../src/lib/ref.js';

let wrapper = null;

async function monter(url) {
  window.history.replaceState({}, '', url);
  wrapper = mount(ReviserApp, {
    attachTo: document.body,
    // VideoFacade n'est pas stubbé : l'iframe YouTube est rendu directement
    // (son src n'est pas téléchargé en test — pas de réseau), et le test (f)
    // vérifie sa structure réelle (enfant de .video-facade — non-régression #41).
  });
  // L'île charge son état (IndexedDB) avant de rendre la barre : on attend la
  // fin du chargement plutôt que de deviner un nombre de ticks.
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
  // Mémorisation du filtre (2027-01-02) : une sélection fondée par un test
  // est restaurée à la visite nu suivante — chaque test part d'une mémoire
  // vierge pour ne pas croiser les modes quotidien/ciblé.
  localStorage.clear();
});

describe('page /reviser/ — bloc filtre fold/unfold (revue du mainteneur)', () => {
  it('(a) /reviser/ nu : bloc « Filtrer la révision » replié, bouton fold/unfold', async () => {
    const w = await monter('/aikidoagro/reviser/');
    // Le bloc existe, replié à l'arrivée, avec un bouton classique.
    const bouton = w.find('button[aria-expanded]');
    expect(bouton.exists(), 'bouton fold/unfold présent').toBe(true);
    expect(bouton.text()).toContain('Filtrer la révision');
    expect(bouton.attributes('aria-expanded')).toBe('false');
    // Déplier : les cases à cocher apparaissent ; le bouton dit « Replier ».
    await bouton.trigger('click');
    expect(bouton.attributes('aria-expanded')).toBe('true');
    expect(bouton.text()).toContain('Replier les filtres');
    const cases = w.findAll('input[type="checkbox"]');
    expect(cases.length).toBeGreaterThan(0);
    // Cocher une valeur bascule la page en mode ciblé.
    await cases[0].setValue(true);
    await flushPromises();
    expect(w.text()).toContain('Révision ciblée —');
    expect(
      w.findAll('button').some((b) => b.text().startsWith('Réviser les')),
    ).toBe(true);
    // La ligne de file ne parle plus de la file quotidienne (revue 2026-12-30) :
    // masquée en mode ciblé avant lancement.
    expect(w.text()).not.toContain('file quotidienne');
  });

  it('(b) arrivée depuis une page de liste : filtre en mode replié, dépliable', async () => {
    const w = await monter('/aikidoagro/reviser/?prog=ffaaa-5eme-kyu');
    expect(w.text()).toContain('Révision ciblée —');
    // La ligne de file ne parle pas de la file quotidienne avant lancement
    // (revue du mainteneur, 2026-12-30) : elle est masquée en mode ciblé.
    expect(w.text()).not.toContain('file quotidienne');
    const bouton = w.find('button[aria-expanded]');
    expect(bouton.text()).toContain('Modifier les filtres');
    // Replié à l'arrivée (exigence du mainteneur, 2026-12-30 bis).
    expect(bouton.attributes('aria-expanded')).toBe('false');
    await bouton.trigger('click');
    expect(bouton.attributes('aria-expanded')).toBe('true');
    expect(bouton.text()).toContain('Replier les filtres');
    // Les panneaux internes (panneaux par dimension) restent minimisés.
    for (const p of w.findAll('details')) {
      expect(p.attributes('open')).toBeUndefined();
    }
  });

  it('(c) lancement : session démarrée, bloc replié, réouverture pendant la session', async () => {
    // Exemple de la spec : Kote gaeshi en FFAAA 3ème Kyu → 4 mouvements.
    const w = await monter('/aikidoagro/reviser/?tech=kote-gaeshi&prog=ffaaa-3eme-kyu');
    const bouton = w.find('button[aria-expanded]');
    await bouton.trigger('click'); // déplier le bloc
    const lancement = w
      .findAll('button')
      .find((b) => b.text().startsWith('Réviser les'));
    expect(lancement, 'bouton de lancement présent').toBeDefined();
    await lancement.trigger('click');
    await flushPromises();
    // Session démarrée : la carte du mouvement est affichée…
    expect(w.text()).toContain('Kote gaeshi');
    // …la ligne de file contextualise la session ciblée (4 cartes dans la
    // sélection, revue du mainteneur 2026-12-30)…
    expect(w.text()).toMatch(/4 cartes restantes dans la session ciblée/);
    // …et le bloc filtre s'est replié au lancement.
    expect(bouton.attributes('aria-expanded')).toBe('false');
    // Rouvrir le bloc pendant la session : retour à la barre, sélection gardée.
    await bouton.trigger('click');
    expect(bouton.attributes('aria-expanded')).toBe('true');
    expect(
      w.findAll('button').some((b) => b.text().startsWith('Réviser les')),
    ).toBe(true);
  });

  it("(e) arrivée ciblée : session active dès l'arrivée, carte proposée dans la sélection", async () => {
    // Symptôme rapporté (revue du mainteneur, 2026-12-30) : à l'arrivée sur
    // ?prog=ffaaa-5eme-kyu, le mouvement proposé ne correspondait pas au
    // filtre (file quotidienne affichée sous le bandeau de la sélection).
    // Attendu : la session ciblée est active dès l'arrivée.
    const w = await monter('/aikidoagro/reviser/?prog=ffaaa-5eme-kyu');
    const { cibles } = selectionRevision(data, { prog: ['ffaaa-5eme-kyu'] });
    const titresAttendus = new Set(cibles.map(titreMouvement));
    // La ligne de file contextualise la session (elle est active) :
    const n = cibles.length;
    expect(w.text()).toContain(
      n > 1
        ? `${n} cartes restantes dans la session ciblée.`
        : '1 carte restante dans la session ciblée.',
    );
    // La carte proposée appartient à la sélection…
    const titreCarte = w.find('p.text-2xl').text();
    expect(titresAttendus.has(titreCarte), `carte « ${titreCarte} »`).toBe(true);
    // …et le bloc filtre est replié (le bandeau dit déjà tout).
    const bouton = w.find('button[aria-expanded]');
    expect(bouton.attributes('aria-expanded')).toBe('false');
  });

  it("(f) lecteur vidéo rendu directement : l'iframe est DANS .video-facade, sans clic (non-régression #41)", async () => {
    // Le mainteneur veut la vidéo affichée directement : plus de « click gate »
    // (l'appel « Voir la vidéo » qui n'injectait l'iframe qu'au clic). Attendu :
    // l'iframe YouTube est rendu tel quel, enfant de .video-facade (sinon le CSS
    // .video-facade iframe ne le dimensionne pas → 300×150, non-régression #41),
    // et sans autoplay imposé.
    const w = await monter('/aikidoagro/reviser/');
    const reveler = w.findAll('button').find((b) => b.text() === 'Révéler');
    expect(reveler, 'bouton Révéler').toBeTruthy();
    await reveler.trigger('click');
    await flushPromises();
    // Plus d'appel à clic : la façade « Voir la vidéo » a disparu…
    expect(w.find('.video-appel').exists(), 'plus de facade « Voir la vidéo »').toBe(false);
    // …et le lecteur est rendu directement, enfant de .video-facade (#41).
    const iframe = w.find('.video-facade iframe');
    expect(iframe.exists(), 'iframe rendu directement dans .video-facade').toBe(true);
    // Pas d'autoplay imposé (demande du mainteneur) : le src ne le mentionne pas.
    expect(iframe.attributes('src') ?? '').not.toContain('autoplay');
  });

  it('régression : la file quotidienne reste affichée sur /reviser/ nu', async () => {
    const w = await monter('/aikidoagro/reviser/');
    // La ligne de file parle de la file quotidienne en mode quotidien.
    expect(w.text()).toMatch(/\d+ cartes? à réviser dans la file quotidienne/);
    // Pas de bandeau de révision ciblée sans paramètre de sélection.
    expect(w.text()).not.toContain('Révision ciblée —');
  });
});