# Set up Physics Anatomy on Windows

## The quick way

From the repository root, in PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup-windows.ps1
```

It installs everything, turns on the pre-push guard and runs every check. It never commits: if a lockfile changed, it prints the commands to commit it on a
branch. The steps below are what it does, if you prefer to run them by hand.

The pre-push guard (`.githooks/pre-push`) refuses any push to `main`, so every change goes
through a branch and a pull request. GitHub cannot enforce branch protection on this private
repository on its current plan, so the guard is what keeps `main` safe.

## By hand

No Docker or database is needed: there is no backend (ADR 0050). You need:

- **Bun 1.4** for the TypeScript workspaces.
- **Git.**
- **uv**, which installs Python 3.14 for you: `powershell -c "irm https://astral.sh/uv/install.ps1 | iex"`.
  It runs the independent physics models in `validation/`.

## 1. Install the TypeScript side

```powershell
cd $HOME\Desktop\physics-anatomy
bun install          # also turns on the pre-push guard (.githooks)
bun run check        # typecheck, lint and tests
```

## 2. Run the physics validation

```powershell
cd validation
uv sync
uv run pytest
```

## 3. Run the web app

```powershell
cd ..
bun run dev     # http://localhost:3000
```

## If git says "detected dubious ownership"

The folder was created through the Claude desktop link. Mark it as safe once:

```powershell
git config --global --add safe.directory C:/Users/morte/Desktop/physics-anatomy
```
