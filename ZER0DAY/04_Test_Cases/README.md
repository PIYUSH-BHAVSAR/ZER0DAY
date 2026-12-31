# Automated checks

Run the backend suites on two disposable PostgreSQL databases on a local server with pgvector. Apply `alembic upgrade head` with `DATABASE_URL` set to each database before using it. Start with both databases empty. These suites exercise synthetic fixtures and stub channel/provider behavior.

## Database A · Transactional and unit tests

Set `HF_TEST_DATABASE_URL` to database A. Run from `backend` with the virtual environment active.

```text
python -m pytest -q --ignore=tests/channels/test_ivr_pg.py --ignore=tests/channels/test_ivr_v2_pg.py --ignore=tests/integration/test_seed.py --ignore=tests/integration/test_historical_pgvector.py
```

## Database B · Seed, historical retrieval and IVR

Set both `HF_TEST_DATABASE_URL` and `HF_TEST_IVR_V2_DATABASE_URL` to database B. Keep the order shown. The seed test populates history, the retrieval test uses the seeded data, then the two IVR suites persist synthetic cases. The historical embedding test requires the embedding model cache or download access.

```text
python -m pytest -q tests/integration/test_seed.py tests/integration/test_historical_pgvector.py tests/channels/test_ivr_pg.py tests/channels/test_ivr_v2_pg.py
```

## Verification for this package

| Check | Result |
| --- | --- |
| Unit and transactional backend group | 174 passed |
| Seed, pgvector retrieval and IVR group | 13 passed |
| Frontend Vitest | 199 passed |
| Frontend production build | Passed. Vite reported bundle-size and mixed import warnings. |
| Live provider paths | Require separately configured credentials and a live demo. |

[Acceptance test cases](Test_Cases.pdf) · [Synthetic sample data](Sample_Test_Data)


## Package-only fixes

The original working checkout supplied the snapshot. The five changed source-snapshot files below fix verification or refresh generated documentation.

- [test_ivr_v2.py](../01_Source_Code/Backend/tests/channels/test_ivr_v2.py) gives the bearer enforcement test a synthetic configured token.
- [test_ivr_v2_pg.py](../01_Source_Code/Backend/tests/channels/test_ivr_v2_pg.py) takes an explicitly opted-in disposable database URL instead of assuming the developer's host and database name.
- [test_intent_route.py](../01_Source_Code/Backend/tests/core/test_intent_route.py) supplies an isolated session for the information route test with stubbed retrieval.
- [openapi.json](../01_Source_Code/Other_Files/contracts/openapi.json) regenerates the schema for two existing optional policy fields. The API implementation stays as in the source snapshot.
- [citizenPages.test.tsx](../01_Source_Code/Frontend/src/features/citizen/tests/citizenPages.test.tsx) updates assertions for the redesigned guest entry and tracking screens.
