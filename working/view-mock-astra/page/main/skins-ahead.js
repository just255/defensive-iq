// ---- Skins painted ahead ----
// Another park needs skins that today's does not. While the menu the page opened on stands there, they are painted one a turn, so that the first
// visit to that park waits less. What is still missing when he leaves the menu or picks a park, that park paints itself (skinPicture). Not
// beside the speed test, whose times they would be in.
async function paintSkinsAhead() {
  do await whenIdle(); while (menu.open && paintAhead());
}
if (menu.open && !speedDue) paintSkinsAhead().catch(error => console.error('Painting skins ahead failed', error));
