# Modular monolith

Piyush maintains a single backend and one Alembic chain. The diagram describes planned dependencies. Three agent packages and independent historical and municipal retrieval packages are empty. Reserve jobs for one APScheduler worker. Centralize auth and permissions in core before introducing private APIs.



```text
Citizen UI [A]       Staff/Public UI [S]
       └────────────── HTTP ───────────────┘
               FastAPI routers [P]
                        |
               Application services [P] <── Channel webhooks [A]
                        |
      ┌─────────────────┼─────────────────┐
  Agents / RAG [P]   Policy/services [P]   Repositories [P]
      |                 |                   |
  AI provider [P]  Outbox / jobs [P]     PostgreSQL [P]
                         |
                typed delivery port [P]
                         |
                channel adapters [A]
```

Allowed: router → service → repository → DB; services → agent/RAG/provider ports; adapter → documented inbound service; jobs → services. Composition root connects dependencies. Schemas are independent shared DTOs. An adapter must not import SQLAlchemy models or directly mutate grievances, and agents cannot execute raw SQL, bypass a gate or close a grievance themselves. Repositories cannot call routes/services. Use dependency injection for clocks/providers, avoid circular imports, and never make an HTTP call to the same backend when an in-process service interface suffices.

- Arjan calls the same intake service for web/IVR/WhatsApp. No duplicate chatbot logic or separate history database.
- Piyush owns delivery scheduling, event creation, retry decisions and persistent status. Arjan implements delivery execution and returns a structured provider result. Never send a second notification from UI or webhook handler.
- Shweta displays backend-derived data, including allowed actions, risk, policy reasons and evidence. No frontend status/deadline calculations as authority.
- All three use the same auth/roles, correlation ID, effective demo clock and audit semantics.
