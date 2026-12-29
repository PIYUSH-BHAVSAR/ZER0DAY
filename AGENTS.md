# Working agreement


- Read DEVELOPMENT_CONTRACT.md (follow its link to the full text), PROJECT_CONTEXT.md and the current task owner's assignment before modifying code.
- Determine the developer/owner from the task. If unspecified and the edit crosses owners, ask or propose a cross-owner plan first.
- Inspect actual repository, git status and existing implementations. Never discard uncommitted teammate changes or restructure working code automatically.
- Modify only that owner's allowed paths from §3. For any shared/other-owner file, list the proposed changes and obtain approval before editing. Do not silently edit lockfiles, migrations, shared auth, main router, global CSS, API schemas/contracts or Compose.
- Reuse existing service/API interfaces. No parallel backend, models, auth, agent or duplicated feature.
- Implement smallest complete vertical functionality; keep policy and authorization in backend; use typed DTOs and fixture mocks for independent local development only.
- Preserve source data, original IDs/timestamps, access controls and idempotency. Never invent missing real integrations or official facts. Protect secrets and sensitive data.
- Add focused tests, run applicable checks, inspect git diff and report precisely which files changed, what works, test results, contract changes/limitations, and next handoff.
- Do not commit/push/merge or modify a teammate's branch unless the operator explicitly requests that action.


Never overwrite another developer’s implementation. Coordinate API changes with consumers and obtain authorization for migrations. Avoid unnecessary dependencies and architecture changes. Report every modified file and integration impact. Never automatically commit, push or merge.
