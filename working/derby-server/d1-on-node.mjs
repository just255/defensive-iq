// A D1 database for the tests: the part of D1's interface that store.mjs uses, on Node's own SQLite. It holds what schema.sql makes.
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

export function newDatabase() {
	const sqlite = new DatabaseSync(":memory:");   // foreign keys are on, as they are in D1
	sqlite.exec(readFileSync(new URL("schema.sql", import.meta.url), "utf8"));
	const pragma = (name) => sqlite.prepare(`PRAGMA ${name}`).get()[name];
	const prepare = (sql, values = []) => {
		const all = () => ({ results: sqlite.prepare(sql).all(...values).map((row) => ({ ...row })), meta: { size_after: database.size() } });
		return { bind: (...given) => prepare(sql, given), all: async () => all(), run: async () => all(), first: async () => all().results[0] ?? null, now: all };
	};
	const database = {
		// In bytes. A test may put its own here.
		size: () => pragma("page_count") * pragma("page_size"),
		prepare: (sql) => prepare(sql),
		// All of them, or none.
		async batch(statements) {
			sqlite.exec("BEGIN");
			try {
				const answers = statements.map((statement) => statement.now());
				sqlite.exec("COMMIT");
				return answers;
			} catch (error) {
				sqlite.exec("ROLLBACK");
				throw error;
			}
		},
		// Every row of every table, for a test to search.
		dump() {
			const tables = sqlite.prepare("SELECT name FROM sqlite_schema WHERE type = 'table'").all();
			return Object.fromEntries(tables.map(({ name }) => [name, sqlite.prepare(`SELECT * FROM ${name}`).all().map((row) => ({ ...row }))]));
		}
	};
	return database;
}
