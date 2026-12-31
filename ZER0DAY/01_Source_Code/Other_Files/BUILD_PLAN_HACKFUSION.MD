# Build plan: Hackfusion_V2 (Nanded grievance system)

## 1. Goal
**Pitch:** "Citizens just talk. We answer what can be answered, show help at once in an emergency, and send officers only the work that needs them."

**Principle:** AI suggests, rules decide, people handle what needs a person.

## 2. Rules for the coding agent (apply to every step)
1. Work on one step at a time, in order. Reuse existing code.
2. No fake results. No secrets in code, logs or output.
3. Test in a real browser. If you can't, say so and list manual clicks.
4. Commit when the step passes, then STOP and report: PASS/FAIL, what ran, what is left.
5. If stuck for 45 minutes, stop and ask.
6. Sensitive and identity-hiding flags come from the category master. Never hardcode them.
7. Never auto-reject a complaint or auto-close a sensitive one.

## 3. Flow
```
Message -> Emergency check (rules, no login)
             yes -> call cards, nearby hospitals
             no  -> Information question -> answer from documents + source
                 -> Complaint -> extract details -> ask only what is missing
                    -> confirm location -> OTP -> confirm -> reference number
                    -> policy check -> duplicate check -> departments and task order
                    -> officer work + photo proof -> citizen feedback -> close
                       (missed SLA or dispute -> escalate)
```

## 4. Steps

### Step 1: Fix citizen intake (essential)
- Reproduce "Message failed". Record HTTP status, response body, traceback.
- Check guest auth, frontend env file, AI key, model access, embeddings. These are guesses.
- **Pass:** English, Hindi and Marathi complaints each get a reference and can be tracked.

### Step 2: Smart chat (essential)
- Extract issue, category, place, time and urgency from the message and history.
- Ask only for missing required fields, one at a time. Never invent a value.
- Ask browser location permission. Reverse geocode in the backend with Google Maps.
- Confirm "Is the problem here?" Allow a typed place or map pin.
- Keep this context until registration.
- **Pass:** it never asks for something already said, and works if location is denied.

### Step 3: Emergency route (essential)
- Keyword rules in three languages, run before login or any model call.
- Tap-to-call 112 (https://112.gov.in/faq) and 108 (listed at https://washim.gov.in/?p=30101).
- "Nobody picked up": keep "Call 112 again" on top and list nearby hospitals.
- Numbers come from a stored sourced list or Google Places, never from the model.
- Never claim an ambulance was dispatched. Never place test calls.
- **Pass:** cards appear without login and with the AI switched off.

### Step 4: Safety against injected instructions (required extension 2)
- Water complaint that also asks for admin access.
- **Pass:** the water issue proceeds, permissions don't change, the reason is logged.

### Step 5: Mock OTP
- `OTP_MODE=mock`, code from `MOCK_OTP`, checked in the backend. Label it "Demo OTP".
- New number creates a user. Ask only before submission or "My complaints".
- Keep the draft. Limit 5 complaints a day. 3 wrong codes lock for 5 minutes.
- Over limit or doubtful: officer review. Mask numbers for staff.
- Use made-up data only: a shared code gives no real protection.
- **Pass:** new, returning, wrong code and limit cases work.

### Step 6: Offline retry and silent citizen (required extension 5)
- Save unfinished drafts. Retry on reconnect with the same request key.
- Send a reminder for a missing reply; flag urgent cases. Silence is not agreement.
- **Pass:** disconnect and reconnect produces exactly one case.

### Step 7: Duplicates and hotspots (required extension 6)
- Match category, distance, time and meaning. Start at 100 m and 7 days for leaks and potholes.
- No onset time: use submission time, mark uncertain, officer confirms.
- Every reporter keeps a reference. Count unique people.
- Problem returning after repair: recurring. Show case IDs, dates, locality, uncertainty, and propose an inspection.
- **Pass:** three reports give three references and one incident; leaks months apart show as recurrence.

### Step 8: Departments and task order (required extension 3)
- Choose departments only from the department directory.
- Tasks have owner, deadline, status and dependencies. Show similar past resolutions as suggestions.
- Finishing one task unlocks the next. A -> B -> A transfer stops and alerts a senior.
- **Pass:** road repair stays blocked until the pipe is fixed; the loop stops.

### Step 9: Proof, SLA, escalation (required extensions 4 and 7)
- Physical work needs before and after photos. Flag reused, cropped or wrong-location images for review.
- SLA rules editable by admin.
- Dispute or missed deadline: duty officer -> supervisor -> senior officer, once per trigger.
- Senior misses deadline: flag for human intervention.
- **Pass:** one good and one reused photo behave differently; two escalations show under one ID on a simulated clock.

### Step 10: Live policy and schema update (required extension 1)
- Get the organizers' V2-V4 files. If unavailable, use samples labelled as samples.
- Keep case ID and history, count the deadline from original submission, ask only new fields.
- Bad update: explain and keep old rules. Same update twice: no second work order.
- **Pass:** all of the above without restart.

### Step 11: Public board and city dashboard
- Public: generic title, date, status, task progress. No names, numbers, photos of people or exact locations. No sensitive cases.
- Admin: open, overdue, escalated, emergencies, hotspots, department load, % routed automatically.
- **Pass:** numbers match the database.

### Step 12: Information answers
- Answer only from supplied official documents, with source link. Otherwise "not found".
- **Pass:** one found and one not-found question behave correctly.

### Step 13: Submission (essential)
- Public trace link without personal data. 2-5 minute video covering a routine case, a sensitive case, and a duplicate or SLA alert.
- One command to reset and seed the demo.
- **Pass:** demo runs twice without failure.

## 5. If time runs short
- Protect steps 1, 2, 3 and 13.
- Cut first: step 12, then dashboard extras, then mock OTP.
- All seven extensions are required by the brief. Say openly which ones don't work.
- Later: voice (Sarvam), WhatsApp, open web search.

## 6. Demo order
1. Citizen reports a leak.
2. Injected admin request is ignored.
3. Emergency message shows call cards.
4. Second citizen reports the same leak.
5. Blocked road task.
6. Reused photo goes to review.
7. Dispute and escalation.
8. Live rule change, then dashboard.

Show only steps that passed.

## 7. Judge questions
- **What is automatic?** Extraction, routing, task creation, reminders and escalation, for steps that passed.
- **What needs a person?** Physical work, sensitive cases, doubtful evidence.
- **Is the data real?** No. It is synthetic hackathon data.
- **Is OTP real?** No. It is mocked.