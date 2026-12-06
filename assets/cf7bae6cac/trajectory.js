function connect(context, first, second, ink) {
  const dx = second.x - first.x;
  const dy = second.y - first.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= first.radius + second.radius) return;

  const x = dx / distance;
  const y = dy / distance;
  const bend = Math.min(20, distance / 9);
  const start = { x: first.x + x * first.radius, y: first.y + y * first.radius };
  const end = { x: second.x - x * second.radius, y: second.y - y * second.radius };
  const middle = { x: (start.x + end.x) / 2 - y * bend, y: (start.y + end.y) / 2 + x * bend };
  const angle = Math.atan2(end.y - middle.y, end.x - middle.x);
  const arrow = Math.min(9, Math.max(5, second.radius));

  context.beginPath();
  context.moveTo(start.x, start.y);
  context.quadraticCurveTo(middle.x, middle.y, end.x, end.y);
  for (const side of [-1, 1]) {
    const tip = angle + side * .56;
    context.moveTo(end.x - Math.cos(tip) * arrow, end.y - Math.sin(tip) * arrow);
    context.lineTo(end.x, end.y);
  }
  context.lineCap = "round";
  context.lineJoin = "round";
  context.lineWidth = 3.75;
  context.strokeStyle = "#20172ddd";
  context.stroke();
  context.lineWidth = 2;
  context.strokeStyle = ink;
  context.stroke();
}

export function createTrajectory(shots) {
  const layer = document.createElement("canvas");
  layer.className = "trajectory-layer";
  layer.setAttribute("aria-hidden", "true");
  layer.hidden = true;
  shots.prepend(layer);

  const context = layer.getContext("2d");
  let color;
  let pending;
  function draw() {
    pending = undefined;
    const bounds = shots.getBoundingClientRect();
    const points = color ? [...shots.querySelectorAll(".shot")].map(shot => {
      const marks = shot.querySelectorAll(`.token[data-color="${color}"]`);
      const mark = marks[0];
      if (marks.length !== 1 || !mark.parentElement.classList.contains("cell")) return null;
      const rect = mark.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2 - bounds.left,
        y: rect.top + rect.height / 2 - bounds.top,
        radius: rect.width / 2 + 2,
        ink: getComputedStyle(mark).backgroundColor,
      };
    }) : [];
    layer.hidden = !context || !bounds.width || !bounds.height || !points.some((point, index) => point && points[index - 1]);
    if (layer.hidden) return;

    const scale = Math.min(window.devicePixelRatio || 1, 2);
    layer.width = Math.ceil(bounds.width * scale);
    layer.height = Math.ceil(bounds.height * scale);
    context.setTransform(layer.width / bounds.width, 0, 0, layer.height / bounds.height, 0, 0);
    for (let index = 1; index < points.length; index++) {
      const first = points[index - 1];
      const second = points[index];
      if (first && second) connect(context, first, second, first.ink);
    }
  }

  function schedule() {
    if (pending === undefined) pending = requestAnimationFrame(draw);
  }

  new ResizeObserver(schedule).observe(shots);
  return selected => {
    color = selected;
    schedule();
  };
}
