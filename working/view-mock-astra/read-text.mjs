// One reader for the files that must read the same on every checkout: git writes CRLF line ends on some, LF on others.
import { readFileSync } from "node:fs";

// The text of the file at `path` (a path or a URL), with LF line ends.
export function readText(path) {
	return readFileSync(path, "utf8").replace(/\r\n/g, "\n");
}
