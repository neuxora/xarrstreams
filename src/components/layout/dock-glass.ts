/** Jarak titik tengah tetes yang diam dari tepi atas bar. */
const RISE = 2;
const DROP = 40;
const CORNER = 16;

/** Garis luar bar. Kalau ada tetes, tepi atasnya melekuk dengan jarak yang sama di sekeliling tetes. */
function outline(W: number, H: number, drop?: { x: number; y: number }) {
  const r = CORNER;
  let left = r;
  let right = r;
  let cup = "";
  if (drop) {
    const { x, y } = drop;
    const R = 25;
    const f = 9;
    const dx = Math.sqrt((R + f) ** 2 - (f - y) ** 2);
    const tx = (dx * R) / (R + f);
    const ty = y + ((f - y) * R) / (R + f);
    left = Math.max(2, Math.min(r, x - dx));
    right = Math.max(2, Math.min(r, W - x - dx));
    cup = `H${x - dx}A${f} ${f} 0 0 1 ${x - tx} ${ty}A${R} ${R} 0 0 0 ${x + tx} ${ty}A${f} ${f} 0 0 1 ${x + dx} 0`;
  }
  return `M0 ${left}A${left} ${left} 0 0 1 ${left} 0${cup}H${W - right}A${right} ${right} 0 0 1 ${W} ${right}V${H - r}A${r} ${r} 0 0 1 ${W - r} ${H}H${r}A${r} ${r} 0 0 1 0 ${H - r}Z`;
}

/** Peta pembelokan gambar di belakang kaca: nol di tengah, makin kuat ke tepi. */
function setLens(
  filter: Element | null,
  W: number,
  H: number,
  radius: number,
  bezel: number,
  reach: number
) {
  const map = filter?.querySelector("feImage");
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  if (!filter || !map || !g || !W || !H) return;
  const img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = x + 0.5 - W / 2;
      const py = y + 0.5 - H / 2;
      const qx = Math.abs(px) - W / 2 + radius;
      const qy = Math.abs(py) - H / 2 + radius;
      const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
      const depth = radius - out - Math.min(Math.max(qx, qy), 0);
      const corner = qx > 0 && qy > 0;
      const nx = corner ? qx / out : Number(qx > qy);
      const ny = corner ? qy / out : Number(qx <= qy);
      const bend = Math.max(0, 1 - Math.max(0, depth) / bezel) ** 2 * 127;
      img.data.set(
        [128 - Math.sign(px) * nx * bend, 128 - Math.sign(py) * ny * bend, 128, 255],
        (y * W + x) * 4
      );
    }
  }
  g.putImageData(img, 0, 0);
  for (const el of [filter, map]) {
    for (const [key, value] of Object.entries({ x: 0, y: 0, width: W, height: H })) {
      el.setAttribute(key, String(value));
    }
  }
  map.setAttribute("href", canvas.toDataURL());
  filter.querySelector("feDisplacementMap")?.setAttribute("scale", String(reach));
}

/** Menggambar kaca dock dan menggerakkan tetesnya. `flow(-1)` = halaman di luar dock, tanpa tetes. */
export function dockGlass(dock: HTMLElement) {
  const pane = dock.querySelector<HTMLElement>(".dock-pane")!;
  const drop = dock.querySelector<HTMLElement>(".dock-drop")!;
  const paths = dock.querySelectorAll(".dock-light path");
  // Hanya Chromium yang bisa membelokkan gambar di belakang elemen; browser lain mendapat blur biasa.
  const bends = /Chrome\//.test(navigator.userAgent);
  dock.toggleAttribute("data-bends", bends);

  let at = -1;
  let placed = false;
  let frame = 0;
  let x = 0;
  let speed = 0;

  const paint = () => {
    const rush = Math.min(1, Math.abs(speed) / 900);
    const y = RISE - rush * 8;
    const d = outline(dock.clientWidth, dock.clientHeight, placed ? { x, y } : undefined);
    paths.forEach((p) => p.setAttribute("d", d));
    pane.style.clipPath = `path("${d}")`;
    drop.style.transform = `translate(${x}px, ${y}px) scale(${1 + rush * 0.16}, ${1 - rush * 0.1})`;
  };

  /** Tetes ditarik seperti beban di ujung pegas, dan berhenti meminta frame begitu diam. */
  const move = (jump: boolean) => {
    const slots = [...dock.querySelectorAll<HTMLElement>(".dock-go")];
    // Di ponsel sebagian halaman ada di balik tombol terakhir, "Lainnya".
    const slot = at < 0 ? undefined : slots[at].offsetWidth ? slots[at] : slots.at(-1);
    slots.forEach((el) => el.toggleAttribute("data-on", el === slot));
    dock.toggleAttribute("data-drop", !!slot);
    cancelAnimationFrame(frame);
    const goal = slot ? slot.offsetLeft + slot.offsetWidth / 2 : 0;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (jump || !slot || !placed || still) {
      x = goal;
      speed = 0;
      placed = !!slot;
      return paint();
    }
    let last = performance.now();
    const step = (now: number) => {
      let left = Math.min(0.25, Math.max(0.001, (now - last) / 1000));
      last = now;
      for (; left > 0; left -= 0.016) {
        const t = Math.min(0.016, left);
        speed += ((goal - x) * 190 - speed * 17) * t;
        x += speed * t;
      }
      const moving = Math.abs(speed) > 2 || Math.abs(goal - x) > 0.3;
      if (!moving) {
        x = goal;
        speed = 0;
      }
      paint();
      if (moving) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  const size = new ResizeObserver(() => {
    if (bends) {
      setLens(dock.querySelector("#dock-bend-bar"), dock.clientWidth, dock.clientHeight, CORNER, 12, 24);
      setLens(dock.querySelector("#dock-bend-drop"), DROP, DROP, DROP / 2, 14, 22);
    }
    move(true);
  });
  size.observe(dock);

  return {
    flow(next: number) {
      at = next;
      move(false);
    },
    stop() {
      size.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}
