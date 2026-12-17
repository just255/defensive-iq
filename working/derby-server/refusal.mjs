// A call the server will not do: a status code, one plain sentence for the player, and what else the page needs to know.
export class Refusal extends Error {
	constructor(status, sentence, more = {}) {
		super(sentence);
		this.status = status;
		this.more = more;
	}
}
