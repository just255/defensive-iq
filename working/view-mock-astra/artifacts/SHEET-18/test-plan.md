## TEST PLAN
v1. S1 to S5 stay as the sheet's rows; only their bases and corrections are listed. One row is added.

| id | checks what | basis | level | automate? | written by | must pass? | status |
|---|---|---|---|---|---|---|---|
| S1 | per sheet, with finding 1's coordinates; each swing must count more than 0 taps inside and outside | S1, item 1 | browser: the drawn points exist only there | yes | builder | yes (P1) | not run |
| S2 | per sheet, with finding 2's numbers | S2, item 2 | browser: slider event and redraw | yes | builder | yes (P1) | not run |
| S3 | per sheet | S3, items 2 and 4 | browser | yes | builder | yes (P2) | not run |
| S4 | per sheet | S4, bb-q1274 | unit | yes | builder | yes (P2) | not run |
| S5 | per sheet | S5, bb-1555 | browser: address and select | yes | builder | yes (P1) | not run |
| U1 | the new pure outline function, given a simple yes/no judge with a known shape that has one sudden step, returns that shape; given an always-no judge, returns empty | Placement row 1 | unit, node | yes | builder | yes (P2) | not run |

Item 7's rim and flash guard gets no row: it is one `ahead` test, checked by reading the diff (P3, bb-1541).

## Change log
- v1, sheet review 1, 2026-12-16 (UTC)
