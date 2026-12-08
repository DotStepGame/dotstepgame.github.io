const WIDTH = 1080;
const formats = {
  post: { height: 1080, inset: 66, mark: 54, title: 62, stats: 118, spacing: 22, section: 31, heading: 32, row: 43, rowGap: 7, footer: 50 },
  story: { height: 1920, inset: 78, mark: 70, title: 79, stats: 158, spacing: 32, section: 46, heading: 43, row: 59, rowGap: 9, footer: 62 },
};

function box(ctx, x, y, width, height, radius, fill, border) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function label(ctx, value, x, y, size, color, { weight = 700, width, align = "left", mono = false } = {}) {
  ctx.font = `${weight} ${size}px ${mono ? "ui-monospace, monospace" : "system-ui, sans-serif"}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  if (width) ctx.fillText(value, x, y, width);
  else ctx.fillText(value, x, y);
}

function drawBrand(ctx, x, y, size) {
  box(ctx, x, y, size, size, size / 4, "#191932", "#a99aff");
  ["#72e6ba", "#ffcb79", "#a995ff", "#ff8ba6"].forEach((color, index) => {
    const cx = x + size * (.34 + (index % 2) * .32);
    const cy = y + size * (.34 + Math.floor(index / 2) * .32);
    ctx.beginPath();
    ctx.arc(cx, cy, size * .118, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  });
  const nameX = x + size + 16;
  label(ctx, "Dot", nameX, y + size / 2, size * .73, "#f5f4ff", { weight: 850 });
  label(ctx, "Step", nameX + ctx.measureText("Dot").width, y + size / 2, size * .73, "#bcacff", { weight: 850 });
}

function drawStat(ctx, stat, x, y, width, height, large) {
  const { solved, total, name, tint } = stat;
  box(ctx, x, y, width, height, 17, tint + "1b", tint + "80");
  label(ctx, `${solved}/${total}`, x + 23, y + height * .35, large ? 57 : 47, tint, { weight: 820, mono: true });
  label(ctx, name, x + 23, y + height * .67, large ? 26 : 23, "#f0eef9", { width: width - 46 });
  const track = width - 46;
  box(ctx, x + 23, y + height - 19, track, 6, 3, "#e5dcff24");
  const filled = total ? track * solved / total : 0;
  if (filled) box(ctx, x + 23, y + height - 19, filled, 6, 3, tint);
}

export function drawProgressCard(canvas, format, summary, copy, publicUrl) {
  const layout = formats[format];
  const story = format === "story";
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  canvas.width = WIDTH;
  canvas.height = layout.height;

  const { share } = copy;
  const { badges, totalBadges } = summary;
  const inset = layout.inset;
  const innerWidth = WIDTH - inset * 2;
  const cols = story || badges.length <= 16 ? 2 : 3;
  const rows = Math.ceil(badges.length / cols);
  const row = story && badges.length > 28 ? 51 : !story && badges.length > 33 ? 39 : layout.row;
  const gridHeight = rows ? rows * row + (rows - 1) * layout.rowGap : 0;
  const contentHeight = layout.mark + layout.title + layout.stats + layout.heading + gridHeight + layout.footer
    + layout.spacing * 3 + layout.section * 2;
  let y = Math.round((layout.height - contentHeight) / 2);

  ctx.fillStyle = "#101326";
  ctx.fillRect(0, 0, WIDTH, layout.height);
  for (const [cx, cy, radius, color] of [
    [153, layout.height * .18, 730, "#7153b367"],
    [966, layout.height * .71, 795, "#2a927746"],
  ]) {
    const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, "#10132600");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, WIDTH, layout.height);
  }
  box(ctx, 22, 22, WIDTH - 44, layout.height - 44, 37, null, "#9f90e655");
  box(ctx, 34, 34, WIDTH - 68, layout.height - 68, 28, null, "#bcacff1c");

  drawBrand(ctx, inset, y, layout.mark);
  y += layout.mark + layout.spacing;
  label(ctx, share.progress, inset, y + layout.title / 2, layout.title, "#f7f5ff", { weight: 790, width: innerWidth });
  y += layout.title + layout.spacing;

  const statGap = 16;
  const statWidth = (innerWidth - statGap) / 2;
  const stats = [
    { solved: summary.solvedLevels, total: summary.totalLevels, name: copy.solvedLevels, tint: "#c5afff" },
    { solved: summary.completedTables, total: summary.totalTables, name: copy.completedWorlds, tint: "#8bf1bf" },
  ];
  stats.forEach((stat, index) => drawStat(ctx, stat, inset + index * (statWidth + statGap), y, statWidth, layout.stats, story));
  y += layout.stats + layout.section;

  label(ctx, share.badges, inset, y + layout.heading / 2, story ? 34 : 27, "#f2eefb", { width: innerWidth - 130 });
  label(ctx, `${badges.length}/${totalBadges}`, WIDTH - inset, y + layout.heading / 2, story ? 32 : 26, "#e1cfff", { align: "right", mono: true });
  y += layout.heading + layout.spacing;
  const badgeGap = story ? 12 : 9;
  const badgeWidth = (innerWidth - (cols - 1) * badgeGap) / cols;
  badges.forEach(({ name, tint }, index) => {
    const x = inset + index % cols * (badgeWidth + badgeGap);
    const lineY = y + Math.floor(index / cols) * (row + layout.rowGap);
    box(ctx, x, lineY, badgeWidth, row, story ? 12 : 10, tint + "18", tint + "65");
    label(ctx, name, x + 13, lineY + row / 2, story ? 27 : cols === 3 ? 22 : 24, tint, { width: badgeWidth - 26 });
  });

  y += gridHeight + layout.section;
  box(ctx, inset, y, innerWidth, layout.footer, 12, "#1c253c", "#a5aad24d");
  label(ctx, share.play, inset + 17, y + layout.footer / 2, story ? 24 : 21, "#b2ebce", { width: innerWidth * .4 });
  const address = publicUrl.replace(/^https:\/\//, "").replace(/\/$/, "");
  label(ctx, address, WIDTH - inset - 17, y + layout.footer / 2, story ? 30 : 25, "#f4f3fc", { align: "right", width: innerWidth * .53, mono: true });
  return true;
}

export function bindProgressShare(dialog, copy, publicUrl) {
  const { share } = copy;
  const canvas = dialog.querySelector("[data-share-canvas]");
  const download = dialog.querySelector("[data-share-download]");
  const native = dialog.querySelector("[data-share-native]");
  const copyButton = dialog.querySelector("[data-share-copy]");
  const status = dialog.querySelector("[data-share-status]");
  const caption = dialog.querySelector("[data-share-text]");
  let current;
  let file;
  let imageUrl;
  let pending = 0;

  function showStatus(message = "") {
    status.textContent = message;
    status.hidden = !message;
  }

  function clearImage() {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = undefined;
    file = undefined;
    download.removeAttribute("href");
    download.setAttribute("aria-disabled", "true");
    native.hidden = true;
  }

  function refresh() {
    if (!current) return;
    const format = dialog.querySelector('input[name="progress-share-format"]:checked').value;
    const ticket = ++pending;
    clearImage();
    showStatus();
    caption.hidden = true;

    const { solvedLevels, totalLevels, completedTables, totalTables, badges, totalBadges } = current;
    const counters = [
      `${solvedLevels}/${totalLevels} ${copy.solvedLevels}`,
      `${completedTables}/${totalTables} ${copy.completedWorlds}`,
      copy.achievements.count(badges.length, totalBadges),
    ];
    caption.value = [`${share.progress} · DotStep`, counters.join(" · "), `${share.play} ${publicUrl}`].join("\n");
    canvas.setAttribute("aria-label", [share.preview, ...counters, ...badges.map(badge => badge.name)].join(". "));
    if (!drawProgressCard(canvas, format, current, copy, publicUrl)) {
      showStatus(share.unavailable);
      return;
    }

    canvas.toBlob(blob => {
      if (ticket !== pending || !dialog.open) return;
      if (!blob) {
        showStatus(share.unavailable);
        return;
      }
      const name = `dotstep-progression-${format}.png`;
      imageUrl = URL.createObjectURL(blob);
      file = new File([blob], name, { type: blob.type });
      download.href = imageUrl;
      download.download = name;
      download.removeAttribute("aria-disabled");
      native.hidden = !navigator.canShare?.({ files: [file] }) || typeof navigator.share !== "function";
    }, "image/png");
  }

  for (const format of dialog.querySelectorAll('input[name="progress-share-format"]')) {
    format.addEventListener("change", refresh);
  }
  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(caption.value);
      caption.hidden = true;
      showStatus(share.copied);
    } catch {
      caption.hidden = false;
      caption.focus({ preventScroll: true });
      caption.select();
      showStatus(share.selectable);
    }
  });
  native.addEventListener("click", async () => {
    if (!file) return;
    const files = [file];
    const data = { files, title: "DotStep", text: caption.value };
    try {
      await navigator.share(navigator.canShare(data) ? data : { files });
    } catch (error) {
      if (error.name !== "AbortError") showStatus(share.shareError);
    }
  });
  dialog.addEventListener("close", () => {
    pending++;
    clearImage();
  });

  return summary => {
    current = summary;
    refresh();
  };
}
