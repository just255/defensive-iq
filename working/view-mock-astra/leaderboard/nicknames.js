// A player's public name: two words from these lists ("Iron Hawk"). The page suggests and shows it, and the friends server
// (working/derby-server) takes the words' ids and refuses every other word. Pure.
//
// A word's id is the word in small letters. Add words at will, but never change or remove one: players already carry it. Every
// first word must read well before every second one to a nine-year-old, and no word is a real person's name.
globalThis.Nicknames = (() => {
	"use strict";

	const FIRST = ["Iron", "Golden", "Bronze", "Copper", "Steel", "Diamond", "Granite", "Marble", "Cobalt", "Thunder",
		"Lightning", "Rocket", "Turbo", "Super", "Mega", "Cosmic", "Atomic", "Electric", "Magic", "Mystery",
		"Mighty", "Heroic", "Bold", "Daring", "Fearless", "Noble", "Loyal", "Royal", "Clever", "Lucky",
		"Happy", "Jolly", "Merry", "Cheerful", "Swift", "Speedy", "Quick", "Rapid", "Zippy", "Snappy",
		"Peppy", "Bouncy", "Flying", "Soaring", "Roaring", "Leaping", "Dashing", "Racing", "Snowy", "Frosty",
		"Windy", "Arctic", "Prairie", "Mountain", "River", "Ocean", "Midnight", "Morning", "Major", "Clutch"];
	const SECOND = ["Hawk", "Eagle", "Falcon", "Owl", "Osprey", "Heron", "Pelican", "Penguin", "Puffin", "Bear",
		"Wolf", "Fox", "Coyote", "Lynx", "Bobcat", "Tiger", "Lion", "Panther", "Leopard", "Walrus",
		"Jaguar", "Puma", "Moose", "Elk", "Bison", "Buffalo", "Mustang", "Bronco", "Otter", "Badger",
		"Rabbit", "Turtle", "Gator", "Shark", "Dolphin", "Orca", "Marlin", "Panda", "Koala", "Kangaroo",
		"Rhino", "Hornet", "Dragon", "Hound", "Puppy", "Slugger", "Catcher", "Pitcher", "Batter", "Fielder",
		"Shortstop", "Runner", "Umpire", "Rookie", "Captain", "Champ", "Homer", "Slider", "Fastball", "Curveball"];
	const wordOf = (list, id) => list.find((word) => word.toLowerCase() === id);

	// Are `ids` one word of each list, in order?
	const known = (ids) => Array.isArray(ids) && ids.length === 2 && Boolean(wordOf(FIRST, ids[0]) && wordOf(SECOND, ids[1]));
	// ["iron", "hawk"] is "Iron Hawk".
	function name(ids) {
		if (!known(ids)) throw new Error(`not a nickname from the lists: ${JSON.stringify(ids)}`);
		return `${wordOf(FIRST, ids[0])} ${wordOf(SECOND, ids[1])}`;
	}

	return { FIRST, SECOND, known, name };
})();
