// Dragging with a finger: phones send touch events, the activities wait for mouse
// drag events. This turns the one into the other.
(() => {
  let drag = null;

  const send = (type, target, touch) =>
    target.dispatchEvent(
      new DragEvent(type, {
        bubbles: true, cancelable: true, composed: true, dataTransfer: drag.data,
        clientX: touch.clientX, clientY: touch.clientY, screenX: touch.screenX, screenY: touch.screenY,
      }),
    );
  const under = (touch) => document.elementFromPoint(touch.clientX, touch.clientY) ?? document.body;

  const begin = (touch) => {
    drag.started = true;
    drag.data = new DataTransfer();
    send("dragstart", drag.source, touch);
    const box = drag.source.getBoundingClientRect();
    const ghost = drag.source.cloneNode(true);
    Object.assign(ghost.style, {
      position: "fixed", left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`,
      margin: 0, opacity: 0.85, pointerEvents: "none", zIndex: 99999,
    });
    document.body.append(ghost);
    drag.ghost = ghost;
  };

  document.addEventListener("touchstart", (e) => {
    const source = e.touches.length === 1 && e.target.closest?.('[draggable="true"]');
    if (!source) return;
    const { clientX: x, clientY: y } = e.touches[0];
    drag = { source, x, y, started: false, over: null };
  }, { passive: true });

  document.addEventListener("touchmove", (e) => {
    if (!drag) return;
    e.preventDefault(); // the page must not scroll with the piece
    const touch = e.touches[0];
    const dx = touch.clientX - drag.x;
    const dy = touch.clientY - drag.y;
    if (!drag.started) {
      if (Math.hypot(dx, dy) < 6) return;
      begin(touch);
    }
    drag.ghost.style.transform = `translate(${dx}px, ${dy}px)`;
    const over = under(touch);
    if (over !== drag.over) {
      const left = drag.over;
      drag.over = over;
      send("dragenter", over, touch);
      if (left) send("dragleave", left, touch);
    }
    send("dragover", over, touch);
  }, { passive: false });

  const end = (e) => {
    if (!drag) return;
    if (drag.started) {
      const touch = e.changedTouches[0];
      if (e.type === "touchend") {
        e.preventDefault();
        send("drop", under(touch), touch);
      }
      send("dragend", drag.source, touch);
      drag.ghost.remove();
    }
    drag = null;
  };
  document.addEventListener("touchend", end, { passive: false });
  document.addEventListener("touchcancel", end);
  // Holding a piece must not start the phone's own dragging as well.
  document.addEventListener("dragstart", (e) => { if (drag && e.isTrusted) e.preventDefault(); }, true);
  document.addEventListener("contextmenu", (e) => { if (drag) e.preventDefault(); });
})();
