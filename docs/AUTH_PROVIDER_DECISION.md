# Production authentication decision

## Current state

The repository contains Supabase client dependencies and a server-side helper
for the learning-profile table (`student_learning_events`). That integration
uses a stable browser viewer cookie and a server service credential; it is not
an authentication system.

The repository now contains an opt-in Supabase Auth bridge for the paid
Cloudflare Pages Functions. It validates the provider access token through
Supabase, maps the verified provider subject into `payment_users` through
`payment_external_identities`, and issues the existing HttpOnly payment
session. It is not active until `AUTH_PROVIDER=supabase`, `AUTH_MODE=managed`,
and the server bindings are configured.

## Required before Live Mode

Select and integrate one managed provider, then verify all of the following:

1. The provider issues and refreshes user sessions securely.
2. The Cloudflare Functions validate the provider session or token without
   trusting browser-supplied user IDs or email addresses.
3. A provider subject is mapped to the durable payment user identity used by
   `order_subjects` and `entitlements`.
4. Logout, account recovery, email verification, rate limits, and account
   deletion have an explicit behavior.
5. The adapter is tested against the protected-content and refund flows before
   setting `AUTH_MODE=managed`.

The bridge is intentionally fail-closed when its bindings or migration are
missing. Supabase is now the candidate provider because it is already present
in the project, but its Auth project settings, email-confirmation policy,
identity migration, and protected-payment regression still require review
before Live Mode is enabled.
