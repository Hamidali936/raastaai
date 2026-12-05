# Uploading to GitHub

1. Create an empty repository on https://github.com/new (no README, no .gitignore).
2. In the project root (the folder that contains `backend/` and `frontend/`):
```powershell
git init
git add .
git status        # check: no venv/, node_modules/, .env, *.db, uploads or *.pt files are listed
git commit -m "RaastaAI: offline-first road safety platform"
git branch -M main
git remote add origin https://github.com/<your-username>/raastaai.git
git push -u origin main
```
3. `.gitignore` already excludes secrets (`.env`), databases, uploads and model weights. Never commit a real `SECRET_KEY`.
4. Add screenshots to `docs/` and a short demo video link to the README before submitting.
5. Optional: add a LICENSE file (e.g. MIT for your code). Remember Ultralytics is AGPL-3.0 if you ship it.
