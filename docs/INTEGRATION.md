# Integrated branch validation

All eight feature branches share the validated develop baseline: compliance, iam, inventory, maintenance, profiles, rentals, shared and subscriptions. Their original commits remain in history; synchronizing branches does not change their authors.

The integrated application connects every context through app.services.js and app.routes.js, provides all API endpoint paths and seeds the mock API collections required by those endpoints. Initial users and profiles remain empty.

The runtime uses Vue and JavaScript, Pinia, Axios and the MIT release of PrimeVue 4. The responsive layout incorporates the compact logo, text and spacing changes. Registration role selection, regional locale preferences, profile keyboard focus and the public terms page remain available.

Before merging develop into main, run:

```powershell
npm ci
npm run build
```

For manual verification, check registration and sign-in for both company roles, profile editing, plan selection, inventory and the request, approval, delivery and return workflow. Use a local database when creating sample records.

New commits and PR titles use English Conventional Commits. Previously published messages are preserved because translating them changes shared commit identifiers.

After saving or committing your local work in WebStorm, update your assigned branch:

```powershell
git fetch origin
git merge --ff-only "origin/$(git branch --show-current)"
```

If the merge reports divergent history, stop and review your local commits before merging normally. Do not discard your changes or force push. Future changes go through feature branch PRs into develop; main receives the tested integration through its own PR.
