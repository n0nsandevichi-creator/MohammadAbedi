// Composition Root for deepseekcode.
// This file is NOT part of core/**. It wires core services and modules together.
// No domain logic, no financial calculations, no direct store access here.

async function bootstrap() {
  const appEl = document.getElementById('app');

  if (!appEl) {
    throw new Error('Missing #app container in index.html');
  }

  // Phase 1 skeleton: render a minimal placeholder.
  // Real UI mounting will be wired in later phases after Core services exist.
  appEl.textContent = 'deepseekcode';
}

bootstrap().catch((err) => {
  console.error('[bootstrap] failed:', err);
});
