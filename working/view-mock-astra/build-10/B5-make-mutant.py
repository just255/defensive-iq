"""B5 step 3: copy the patched index.html into build-10/mutants/<id>/ and make one exact-text change there."""
import os
import sys

OLD = "out.timing_miss = HitOval.read(oval, aimed, ball).hit;"
NEW = {
    "M15a": "out.timing_miss = HitOval.read(oval, swing.aim, ball).hit;",
    "M15b": "out.timing_miss = !read.hit && HitOval.read(oval, aimed, ball).hit;",
}


def main():
    mid = sys.argv[1]
    src = open("index.html", "rb").read().decode("utf8")
    n = src.count(OLD)
    print(f"{mid}: old text found {n} time(s)")
    if n != 1:
        sys.exit(1)
    out = src.replace(OLD, NEW[mid])
    dst = os.path.join("build-10", "mutants", mid, "index.html")
    open(dst, "wb").write(out.encode("utf8"))
    m = open(dst, "rb").read().decode("utf8")
    print(f"{mid}: in copy old {m.count(OLD)}, new {m.count(NEW[mid])}, lines differ "
          f"{sum(a != b for a, b in zip(src.split(chr(10)), m.split(chr(10))))}")


main()
