# B1 step 3: paste build-12/leverage-slice.txt verbatim in place of the one marker line in index.html.
import sys

page, slice_file = sys.argv[1], sys.argv[2]
marker = "LEVERAGE_SLICE_PASTE\n"
text = open(page, "rb").read().decode("utf-8")
paste = open(slice_file, "rb").read().decode("utf-8")
print("marker count", text.count(marker), "paste lines", paste.count("\n"), "paste CR", paste.count("\r"))
if text.count(marker) != 1 or not paste.endswith("\n") or "\r" in paste:
    sys.exit("b1_paste: marker not found exactly once, or the paste is not LF-terminated")
open(page, "wb").write(text.replace(marker, paste).encode("utf-8"))
print("pasted")
