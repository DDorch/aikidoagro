# Prototype — viewer 3D kamae (jetable)

Personnages 3D pivotables extraits de [jop3/kamae](https://github.com/jop3/kamae)
(code MIT, mannequin MakeHuman CC0 1.0). Séquence de démonstration :
`katatedori_ikkyo` (grepp → kuzushi → kake).

## Ce qui est versionné ici

- `index.html` — page minimale au contrat DOM de `tools/viewer.js` /
  `tools/gallery.py` : `.media[data-slug][data-figures]` + `<video>` +
  boutons `.mode`, le tout dans un `article.tech`, et une liste
  `.phases` (boutons `.phase` avec `data-t` et `.pname`) câblée sur
  `window.kamaeViewer.seek`. Sans l'ancêtre `.tech`, `setTime` plante sur
  `closest('.tech')` null.
- `viewer.js` — copié de `tools/viewer.js` du dépôt kamae (three.js r160,
  OrbitControls, lecture/allure/saut de phase).
- `media/` — **non versionné** (8,7 Mo) : figures en glTF JSON + textures et
  mouvement en base64. Régénérables :

```sh
git clone --depth 1 https://github.com/jop3/kamae.git
cd kamae && godot --headless --path . --import          # Godot 4.6.x
XDG_DATA_HOME=/tmp/godotdata godot --headless --path . -s tools/export_viewer.gd -- \
    sequences/katatedori_ikkyo.json poses /tmp/kamae-export --characters
pip install pillow
python3 tools/slim_glb.py /tmp/kamae-export/tori.glb /tmp/kamae-export/tori.slim.glb
python3 tools/slim_glb.py --gltf /tmp/kamae-export/tori.slim.glb \
    <dest>/tori.gltf.json <dest>/tori_tex        # idem pour uke1
# puis coller le base64 du .motion.bin dans <dest>/katatedori_ikkyo.motion.json
```

(Note : les `uri` d'images du glTF sortent en chemins absolus ; les mettre
en noms de fichiers simple avant publication.)

## Décision suspendue

La 3D côté client (three.js + glTF statiques) est compatible avec un
hébergement statique type free.fr ; three.js doit être vendorisé en
production au lieu du CDN jsdelivr. À décider : la 3D en complément de la
planche 2D (variante B du prototype `svg-poses.html`), ou à la place.