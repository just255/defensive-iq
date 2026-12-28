// Who he is, at the top left: his number small over his name, and a pencil, all one button. A long name is written smaller, down to the
// size of his number, and then on two lines: it is never cut, and where he stands whole it stays clear of his head.

const CLEAR = 8;   // pixels at least from the title to his head
const HEAD = .07;   // from the middle of the stage to the side of his helmet at most, as a share of the stage's height

// `stage` is where he stands, in its middle. Gives show({ name, number }), the number '' for none.
export function makeTitle(button, stage, open) {
  const number = button.querySelector('#title-number'), name = button.querySelector('#title-name');
  const sizeOf = part => parseFloat(getComputedStyle(part).fontSize);
  function fit() {
    name.style.fontSize = name.style.maxWidth = '';
    const { left, width, height } = stage.getBoundingClientRect();
    if (!width) return;   // the screen is not laid out yet; the observer below comes when it is
    const over = () => button.getBoundingClientRect().right - (left + width / 2 - HEAD * height - CLEAR), smallest = sizeOf(number);
    for (let size = sizeOf(name); size > smallest && over() > 0;) {
      size = Math.max(size - 1, smallest);
      name.style.fontSize = `${size}px`;
    }
    if (over() > 0) name.style.maxWidth = `${name.getBoundingClientRect().width - over()}px`;   // the rest goes to a second line
  }
  button.onclick = open;
  new ResizeObserver(fit).observe(stage);
  return {
    show(who) {
      name.textContent = who.name;
      number.textContent = `No. ${who.number}`;
      number.hidden = who.number === '';
      fit();
    },
  };
}
