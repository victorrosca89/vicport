# Portofoliu VicPort — codul sursă

Aici e codul sursă (React + Vite + Tailwind) al paginii `portofoliu.html`.
Folderul NU se publică pe GitHub Pages: workflow-ul publică doar `frontend/`.

Pagina citește postările publice direct din API-ul VicPort
(`https://victorrosca89-room89.hf.space/api/posts`). Nu are nevoie de server propriu.

## Cum reconstruiești pagina după o modificare

```bash
cd "Github Pages/portofoliu-sursa"
yarn install
VITE_VICPORT_API=https://victorrosca89-room89.hf.space \
  npx vite build --base ./ --outDir dist-portofoliu --assetsDir assets/portofoliu
```

Apoi:
1. copiază `dist-portofoliu/assets/portofoliu/` peste `frontend/assets/portofoliu/` (șterge întâi fișierele vechi);
2. copiază `dist-portofoliu/index.html` ca `frontend/portofoliu.html`
   (schimbă iconița în `./assets/logo-96.png`).

## Unde e ce
- `src/pages/Home.tsx` — pagina
- `src/components/vicport/` — Hero, dosarele 3D, fereastra postării, Setări (Efecte 3D), subsol
- `src/lib/vicport.ts` — culorile temelor, linkurile platformei, citirea API-ului
- `src/index.css` — fonturi, culori, animații
