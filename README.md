# Falling Keywords Game

A React + Vite typing game where topic-based keywords fall from the top of the
arena. The user can choose Java, React, Angular, or Python. The keyword lists are
maintained in `src/keywords.json`.

The player must type each complete falling word before it touches the ground. If
one word lands, the game ends.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL shown by Vite, usually:

```text
http://127.0.0.1:5173
```

## Check production build

```bash
npm run build
npm run lint
```
