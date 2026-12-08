# Deployment and activation

These files document the Academy integration boundary for LUMAN OS. Adding them does not deploy a receiver or connect the Academy to another application.

## Use as a knowledge module

Load `instructions.md`, `integration_contract.md` and `test_prompts.md` alongside the current Human Sovereignty Constitution. Treat a private user-supplied progress handoff as the current learning source. Never assume the public repository contains current scores or notes. Keep the existing LUMAN OS interface and unrelated bridge decisions intact.

## Academy application

The application is maintained in its existing private Sites source repository. It builds a Cloudflare Worker at `dist/server/index.js`, retains the existing D1 summary table and owner access policy, and requires its existing owner allowlist secret. No secrets or actual learner records belong in this public documentation module.

Application validation covers the 39 course-module views, deterministic calculations, legacy migration, privacy boundaries, summary compatibility and narrow layouts. Rollback uses the preceding saved application version plus a preserved device backup; do not reset a writer or discard new evidence to resolve a conflict.

## External connection gate

The remaining implementation is a private authenticated receiver, account mapping, scoped transport, durable idempotency, reconciliation and verified readback. Use the acceptance cases in the contract before enabling it. Product licenses and enterprise tenant access must be independently available for any vendor-specific exercise.

The Operations Laboratory's ten named tools require their own bounded implementation and evaluation. Their conceptual roadmaps are not evidence of autonomous operation.
