// ---- Skins painted ahead ----
// Another park needs skins that the one on does not. While the menu the page opened on stands there, they are painted one a turn, so that the first
// visit to that park waits less. What is still missing when he leaves the menu or picks a park, that park paints itself (skinPicture). Not
// beside the speed test, whose times they would be in.
async function paintSkinsAhead() {
  await parkScene.coming();   // the picture that holds the skins is made by the first park that stands
  do await whenIdle(); while (menu.open && paintAhead());
}
if (menu.open && !speedDue) paintSkinsAhead().catch(error => console.error('Painting skins ahead failed', error));
