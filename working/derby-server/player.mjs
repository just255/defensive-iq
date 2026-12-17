// A player as an answer shows him. Nothing else of his row ever leaves the server.
import "../view-mock-astra/leaderboard/nicknames.js";

// To anyone who has his friend code.
export const shown = ({ code, nickname }) => ({ code, name: Nicknames.name(nickname) });
// To his own phone: also whether a Google account is joined to him.
export const own = (player) => ({ ...shown(player), google: player.google });
