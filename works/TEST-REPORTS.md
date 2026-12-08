# Test Reports

### TEST-001 | 2026-12-08 13:45 | pre-merge | master
Build: PASS   Lint: PASS   Unit: 9/9   Integration: 3/3   Black-box: 3/3
Failures: none   Fixes: CHG-001, CHG-002

### TEST-002 | 2026-12-08 13:52 | pre-merge | main
Build: PASS (main 181.87 kB, DoctorPanel 2.37 kB)   Lint: n/a   Unit: 6/6   Integration: n/a   Black-box: n/a
Failures: none   Fixes: CHG-003

### TEST-003 | 2026-12-08 14:03 | post-merge | main/77150e1
Build: PASS (frontend 182.04 kB + DoctorPanel 2.37 kB)   Lint: PASS   Unit: 15/15   Integration: 3/3   Black-box: 3/3
Failures: none   Fixes: none

### TEST-004 | 2026-12-08 14:25 | post-merge | main
Build: PASS (FE 182.04 kB + DoctorPanel 2.37 kB)   Lint: PASS   Unit: 15/15   Integration: 3/3   Black-box: 3/3
Failures: none   Fixes: CHG-005

### TEST-005 | 2026-12-08 14:55 | post-merge | main/452d810 (v1.0.0)
Build: PASS (FE 182.04 kB + DoctorPanel 2.37 kB)   Lint: PASS   Unit: 15/15   Integration: 3/3   Black-box: 12 attack classes PASS (race [201, 409])
Failures: none   Fixes: CHG-006

### TEST-006 | 2026-12-08 14:59 | post-merge | main/1a67233 (v1.0.0)
Build: PASS (FE 182.04 kB + DoctorPanel 2.37 kB)   Lint: PASS   Unit: 15/15   Integration: 3/3   Black-box: E2E smoke + contract PASS (built preview + live Atlas backend)
Failures: none   Fixes: CHG-007

### TEST-007 | 2026-12-08 15:28 | post-merge | feature/admin-panel/38f20f6
Build: PASS (FE 194.56 kB, DoctorPanel 3.96 kB, AdminPanel 23.58 kB)   Lint: PASS   Typecheck: PASS (BE+FE)   Unit+Int: 28/28 (BE 22/22 + FE 6/6)   Black-box: DEMO_MODE=false E2E Regression PASS + seedAdmin + backfillSlotLock (125 updated)
Failures: none   Fixes: CHG-009

### TEST-008 | 08-12-26 03:05 PM | pre-push | feature/admin-panel
Build: PASS (FE 194.56 kB, DoctorPanel 3.96 kB, AdminPanel 23.58 kB)   Lint: PASS   Typecheck: PASS (BE+FE)   Unit+Int: 28/28 (BE 22/22 + FE 6/6)   Secret scan: 0 matches
Failures: none   Fixes: CHG-010

### TEST-009 | 08-12-26 03:20 PM | pre-merge | design/neumorphism
Build: PASS (FE 200.33 kB, CSS 21.34 kB, DoctorPanel 5.05 kB, AdminPanel 23.59 kB)   Lint: PASS   Typecheck: PASS (BE+FE)   Unit+Int: 28/28 (BE 22/22 + FE 6/6)   WCAG contrast script: all surface/pill/button pairs >= 4.5:1
Browser inspection: Chrome DevTools unavailable (DevToolsActivePort missing); verified breakpoints cleanly via CSS/build audit.
Failures: none   Fixes: CHG-011
