import { streakFlamePaths } from "./icons.js";

const WIDTH = 1080;
const formats = {
  post: {
    height: 1080, inset: 66, verticalInset: 48,
    mark: 52, title: 58, stats: 108, daily: 82, dailyGap: 12,
    spacing: 18, section: 25, heading: 31, featured: 86, featuredGap: 12, row: 41, rowGap: 6, footer: 48,
  },
  story: {
    height: 1920, inset: 78, verticalInset: 78,
    mark: 70, title: 79, stats: 158, daily: 112, dailyGap: 16,
    spacing: 32, section: 46, heading: 43, featured: 114, featuredGap: 17, row: 59, rowGap: 9, footer: 62,
  },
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

function dailyCounters(copy, { current = 0, best = 0, total = 0 } = {}) {
  const { daily } = copy;
  return [
    { name: daily.current, value: daily.days(current), tint: "#8cdbc5" },
    { name: daily.best, value: daily.days(best), tint: "#f3d37e" },
    { name: daily.total, value: String(total), tint: "#a9d2ff" },
  ];
}

function drawMilestoneEmblem(ctx, badge, x, y, size) {
  const { milestone, tiers, filledTiers, tint } = badge;
  label(ctx, String(milestone), x + size / 2, y + size * .34, size * .43, tint, { weight: 820, align: "center", mono: true });
  const columns = 4;
  const rows = Math.ceil(tiers / columns);
  const spacing = size * .11;
  const firstDotX = x + (size - (columns - 1) * spacing) / 2;
  const firstDotY = y + size * .72 - (rows - 1) * spacing / 2;
  for (let index = 0; index < tiers; index++) {
    const dotX = firstDotX + index % columns * spacing;
    const dotY = firstDotY + Math.floor(index / columns) * spacing;
    ctx.beginPath();
    ctx.arc(dotX, dotY, size * .037, 0, Math.PI * 2);
    ctx.fillStyle = index < filledTiers ? tint : "#4a5067";
    ctx.fill();
  }
}

function drawStreakEmblem(ctx, badge, x, y, size) {
  const { streak, tint } = badge;
  ctx.save();
  ctx.translate(x + size * .20, y + size * .07);
  ctx.scale(size * .60 / 24, size * .60 / 24);
  ctx.fillStyle = tint;
  ctx.fill(new Path2D(streakFlamePaths.flame));
  ctx.fillStyle = "#fff3d4";
  ctx.fill(new Path2D(streakFlamePaths.core));
  if (streak === 100) {
    ctx.strokeStyle = tint;
    ctx.lineWidth = 1.25;
    ctx.lineCap = "round";
    ctx.stroke(new Path2D(streakFlamePaths.sparks));
  }
  ctx.restore();
  label(ctx, String(streak), x + size / 2, y + size * .81, size * .26, tint, { weight: 820, align: "center", mono: true });
}

function drawFeaturedBadge(ctx, badge, x, y, width, height, copy, story) {
  const { name, tint, milestone } = badge;
  const background = ctx.createLinearGradient(x, y, x + width, y + height);
  background.addColorStop(0, tint + "48");
  background.addColorStop(1, tint + "18");
  box(ctx, x, y, width, height, 15, background, tint + "aa");

  const padding = story ? 14 : 11;
  const size = height - 2 * padding;
  const emblemX = x + padding;
  const emblemY = y + padding;
  box(ctx, emblemX, emblemY, size, size, size * .21, "#14192c", tint + "c9");
  if (milestone) drawMilestoneEmblem(ctx, badge, emblemX, emblemY, size);
  else drawStreakEmblem(ctx, badge, emblemX, emblemY, size);

  const textX = emblemX + size + 15;
  const maxWidth = x + width - textX - 15;
  label(ctx, name, textX, y + height * .38, story ? 34 : 28, tint, { weight: 800, width: maxWidth });
  label(ctx, milestone ? copy.solvedLevels : copy.daily.best, textX, y + height * .68, story ? 24 : 21, "#e5e3f2", { width: maxWidth });
}

export function drawProgressCard(canvas, format, summary, copy, publicUrl) {
  const layout = formats[format];
  const story = format === "story";
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  canvas.width = WIDTH;
  canvas.height = layout.height;

  const { share } = copy;
  const { featured = [], badges, earnedBadges = badges.length + featured.length, totalBadges } = summary;
  const inset = layout.inset;
  const innerWidth = WIDTH - inset * 2;
  const featuredHeight = featured.length ? layout.featured : 0;
  const featuredSpacing = featured.length && badges.length ? layout.featuredGap : 0;
  const fixedHeight = layout.mark + layout.title + layout.stats + layout.daily + layout.dailyGap
    + layout.heading + layout.footer + layout.spacing * 3 + layout.section * 2 + featuredHeight + featuredSpacing;
  const gridBudget = layout.height - 2 * layout.verticalInset - fixedHeight;
  const rowsAtPreferredSize = Math.floor((gridBudget + layout.rowGap) / ((story ? 42 : 29) + layout.rowGap));
  const cols = Math.max(2, Math.min(story ? 3 : 4, Math.ceil(badges.length / rowsAtPreferredSize)));
  const rows = Math.ceil(badges.length / cols);
  const row = rows ? Math.min(layout.row, Math.floor((gridBudget - (rows - 1) * layout.rowGap) / rows)) : 0;
  const gridHeight = rows ? rows * row + (rows - 1) * layout.rowGap : 0;
  let y = Math.round((layout.height - fixedHeight - gridHeight) / 2);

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
  y += layout.stats + layout.dailyGap;

  const dailyWidth = (innerWidth - 2 * statGap) / 3;
  dailyCounters(copy, summary.daily).forEach(({ name, value, tint }, index) => {
    const x = inset + index * (dailyWidth + statGap);
    box(ctx, x, y, dailyWidth, layout.daily, 14, tint + "1b", tint + "80");
    label(ctx, value, x + 17, y + layout.daily * .35, story ? 38 : 32, tint, { weight: 820, width: dailyWidth - 34 });
    label(ctx, name, x + 17, y + layout.daily * .73, story ? 25 : 21, "#f0eef9", { width: dailyWidth - 34 });
  });
  y += layout.daily + layout.section;

  label(ctx, share.badges, inset, y + layout.heading / 2, story ? 34 : 27, "#f2eefb", { width: innerWidth - 130 });
  label(ctx, `${earnedBadges}/${totalBadges}`, WIDTH - inset, y + layout.heading / 2, story ? 32 : 26, "#e1cfff", { align: "right", mono: true });
  y += layout.heading + layout.spacing;
  const badgeGap = story ? 12 : 9;
  const featuredWidth = (innerWidth - badgeGap) / 2;
  featured.forEach((badge, index) => {
    const x = inset + index * (featuredWidth + badgeGap);
    drawFeaturedBadge(ctx, badge, x, y, featuredWidth, featuredHeight, copy, story);
  });
  y += featuredHeight + featuredSpacing;

  const badgeWidth = (innerWidth - (cols - 1) * badgeGap) / cols;
  const badgeFont = Math.min(row - 8, story ? 27 : 24);
  badges.forEach(({ name, tint }, index) => {
    const x = inset + index % cols * (badgeWidth + badgeGap);
    const lineY = y + Math.floor(index / cols) * (row + layout.rowGap);
    box(ctx, x, lineY, badgeWidth, row, story ? 12 : 10, tint + "18", tint + "65");
    label(ctx, name, x + 13, lineY + row / 2, badgeFont, tint, { width: badgeWidth - 26 });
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

    const { solvedLevels, totalLevels, completedTables, totalTables, featured, badges, earnedBadges, totalBadges } = current;
    const counters = [
      `${solvedLevels}/${totalLevels} ${copy.solvedLevels}`,
      `${completedTables}/${totalTables} ${copy.completedWorlds}`,
      copy.achievements.count(earnedBadges, totalBadges),
    ];
    caption.value = [`${share.progress} · DotStep`, counters.join(" · "), `${share.play} ${publicUrl}`].join("\n");
    const dailyLabels = dailyCounters(copy, current.daily).map(({ name, value }) => `${name} · ${value}`);
    const badgeNames = [...featured, ...badges].map(badge => badge.name);
    canvas.setAttribute("aria-label", [share.preview, ...counters, ...dailyLabels, ...badgeNames].join(". "));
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
