// Whose allowance a caller uses up: the network he calls from. Pure, and no error here repeats the address.
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

// An IPv4 address is one home's, and stands for itself. An IPv6 home has a whole /64, 2^64 addresses, so its first four groups stand
// for them all.
export function networkOf(address) {
	if (IPV4.test(address)) return address;
	const url = `http://[${address}]/`;
	if (!URL.canParse(url)) throw new Error("a call came with an address that cannot be read");
	// A URL writes every form of one address the same way: small letters, no leading zeros, "::" for one run of zeros.
	const [before, after = []] = new URL(url).hostname.slice(1, -1).split("::").map((half) => half.split(":").filter(Boolean));
	const groups = [...before, ...Array(8 - before.length - after.length).fill("0"), ...after];
	// An IPv4 address in IPv6 clothes, ::ffff:203.0.113.7.
	if (groups.slice(0, 6).join(":") === "0:0:0:0:0:ffff") return groups.slice(6).flatMap((group) => [parseInt(group, 16) >> 8, parseInt(group, 16) & 255]).join(".");
	return `${groups.slice(0, 4).join(":")}::/64`;
}
