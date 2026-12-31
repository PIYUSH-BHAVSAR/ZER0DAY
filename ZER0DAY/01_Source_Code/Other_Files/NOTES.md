# Notes outside the current build step

- `SCHEDULER_ENABLED` appears in `.env.example`, but `backend/app/jobs/scheduler.py:start` starts the scheduler without checking it. Step 1 used empty outbound email and WhatsApp credentials to keep the isolated demo from sending notifications. Review this setting separately.
