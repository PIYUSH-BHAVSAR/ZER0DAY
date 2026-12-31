# Frontend
Shweta maintains App, app/routes.ts and shared infrastructure. Each feature exports routes.tsx and owns its pages, hooks, tests and endpoint wrappers. Arjan owns citizen. Use shared/api/client.ts for transport and links for cross-feature navigation. Never import another feature’s private state.
