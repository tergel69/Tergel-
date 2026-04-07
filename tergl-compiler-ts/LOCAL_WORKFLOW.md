# Tergel+ Local Workflow

## Build compiler

```bash
npm install
npm run build
```

## Check one file

```bash
node dist/cli/main.js check -i examples/pong.trgl
```

## Live browser preview (React target)

```bash
node dist/cli/main.js preview -i my-web/src/main.trgl
node dist/cli/main.js preview -i my-game/src/main.trgl -p 4174
```

Then open the printed localhost URL in your browser.

## Scaffold new projects

```bash
node dist/cli/main.js init --name my-web --template web
node dist/cli/main.js init --name my-game --template game
node dist/cli/main.js init --name my-docs --template docs
```

## Run all local tests

```bash
node dist/cli/main.js test
```

`trglc test` scans `examples/` and `tests/` for `.trgl` files.
- normal `.trgl` files must pass
- `*.fail.trgl` files are expected to fail

## Game iteration loop

1. Start from `examples/pong.trgl`.
2. Duplicate it into `tests/pass/` with a new name while experimenting.
3. Run `npm test` often.
4. Add negative parser/type tests under `tests/fail/*.fail.trgl`.

This gives you a fast local loop for language + game DSL evolution.
