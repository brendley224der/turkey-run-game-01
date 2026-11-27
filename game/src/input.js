// Keyboard + mouse input, one job: turn presses and clicks into game intents
// (jump, slide, hide, pause, confirm) and expose the on-screen buttons.
export const KEYS = {
  jump: ['Space', 'ArrowUp', 'KeyW'],
  slide: ['ArrowDown', 'KeyS'],
  hide: ['ArrowDown', 'KeyS', 'KeyH'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
  // Enter only: Space is already jump, and firing both would start the run
  // and immediately pause it again.
  confirm: ['Enter'],
};

export function createInput(onAction) {
  const held = new Set();
  const justPressed = new Set();

  function keyOf(event) {
    return event.code;
  }

  function onKeyDown(event) {
    const code = keyOf(event);
    if (KEYS.jump.includes(code) || KEYS.slide.includes(code) || code === 'Space') {
      event.preventDefault();
    }
    if (!event.repeat) justPressed.add(code);
    held.add(code);
    if (KEYS.jump.includes(code) && !event.repeat) onAction('jump');
    if (KEYS.slide.includes(code) && !event.repeat) onAction('slide-press');
    if (KEYS.pause.includes(code) && !event.repeat) onAction('pause');
    if (KEYS.mute.includes(code) && !event.repeat) onAction('mute');
    if (KEYS.confirm.includes(code) && !event.repeat) onAction('confirm');
  }

  function onKeyUp(event) {
    held.delete(keyOf(event));
    if (KEYS.slide.includes(keyOf(event))) onAction('slide-release');
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    isHeld(code) {
      return held.has(code);
    },
    movingLeft() {
      return KEYS.left.some((code) => held.has(code));
    },
    movingRight() {
      return KEYS.right.some((code) => held.has(code));
    },
    sliding() {
      return KEYS.slide.some((code) => held.has(code));
    },
    /** Buttons the canvas draws call this with their action name. */
    click(action) {
      onAction(action);
    },
    consumePressed(code) {
      const had = justPressed.has(code);
      justPressed.delete(code);
      return had;
    },
    endFrame() {
      justPressed.clear();
    },
  };
}
