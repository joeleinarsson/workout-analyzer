# Workout Analyzer

Import strength-training history from different workout apps and browse it in one place. Everything runs in the browser; data is stored locally in IndexedDB and never leaves your machine.

## Supported imports
| App         | Notes                                                    |
| ----------- | -------------------------------------------------------- |
| Strong      | Current CSV export (with `Timezone` and `Group` columns) |
| Hevy        | CSV export; dates are read as local time                 |
| StrengthLog | CSV export                                               |

## Getting started
```sh
nvm use        # Node 24
npm install
npm run dev
```

## Scripts
| Command             | What it does                    |
| ------------------- | ------------------------------- |
| `npm run dev`       | Start the dev server            |
| `npm test`          | Run unit tests (Vitest)         |
| `npm run typecheck` | Type-check the project          |
| `npm run lint`      | Lint with ESLint                |
| `npm run format`    | Format with Prettier            |
| `npm run build`     | Production build into `dist/`   |

## Planned features
See [docs/FEATURES.md](docs/FEATURES.md).
