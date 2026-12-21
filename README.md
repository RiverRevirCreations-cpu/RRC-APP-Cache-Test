# RRC-APP Cache Isolation Test

This is an isolated GitHub Pages test harness for verifying service-worker cache cleanup boundaries on the shared `riverrevircreations-cpu.github.io` origin.

## Safety design

- Runs only under `/RRC-APP-Cache-Test/`; it does not register a worker for `/RRC-APP/` or the Management PWA path.
- Uses the test-only cache prefix `rrc-shell-cache-test-`.
- Creates a management-style sentinel cache named `rrc-management-shell-cache-isolation-sentinel`.
- Creates an older test cache named `rrc-shell-cache-test-old`.
- The test worker should remove the older test cache while preserving the management sentinel and the production `rrc-shell-v22` cache.

This validates the prefix-filtering behavior without risking deletion of production RRC-APP caches. It is a test fixture, not a deployable replacement for the production service worker.

## Test

1. Enable GitHub Pages for this repository from `main` / root.
2. Open the Pages URL and wait for the status report.
3. Confirm the older test cache is gone and the management sentinel remains.
4. Confirm no production cache was deleted.
5. Do not clear site data or unregister workers belonging to other RRC apps.
