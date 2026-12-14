"""Make B2's browser mutants: each a copy of J/index.html with one exact-text change (sheet-B2 step 4)."""
import hashlib
import os
import sys

J = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MUTANTS = [
    ("M13a", "const LATE_TAP_MS = TL.Contact.MS_PER_S * TL.Contact.WINDOW_FOUL;", "const LATE_TAP_MS = 60;"),
    ("M13b", "(pitch.flightMs+LATE_TAP_MS)*pitch.stretch", "(pitch.flightMs+60)*pitch.stretch"),
    ("M14", "const reason = c.timing_miss ? timingPhrase",
     "const reason = Math.abs(c.dt_ms) > LATE_TAP_MS ? timingPhrase"),
]


def main():
    src = open(os.path.join(J, "index.html"), "rb").read()
    bad = 0
    for mid, old, new in MUTANTS:
        n = src.count(old.encode("utf-8"))
        out_dir = os.path.join(J, "build-10", "mutants", mid)
        if n != 1:
            print(f"{mid}: old text found {n} times - not written")
            bad += 1
            continue
        os.makedirs(out_dir, exist_ok=False)
        body = src.replace(old.encode("utf-8"), new.encode("utf-8"))
        open(os.path.join(out_dir, "index.html"), "wb").write(body)
        print(f"{mid}: old 1, new now {body.count(new.encode('utf-8'))}, bytes {len(src)} -> {len(body)}, "
              f"sha256 {hashlib.sha256(body).hexdigest()[:12]}")
    print(f"mutants {len(MUTANTS)}, written {len(MUTANTS) - bad}, skipped {bad}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
