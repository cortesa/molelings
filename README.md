# React Lemmings

Use Node.js 26 LTS and npm (`nvm use` if you use nvm). Node.js 24 LTS is also supported.

```sh
npm ci
npm start       # http://localhost:3000
npm test        # runs the render smoke test
npm run build   # writes the production site to build/
npm run preview # serves the production build locally
```

The app uses React 19, Vite for development and production builds, and Vitest with jsdom for tests.
