// =========================================================================
// STARWISH 3D FLOATING ISLAND ARCHIPELAGO ENGINE (COMMERCIAL MARIO WORLD STYLE)
// Features:
//  - Big 600px widescreen 3D viewport with 360-degree drag orbit & scroll zoom
//  - Huge sculpted organic 3D floating island lands (radius 68-86) with layered cliffs
//  - Biome scenery on every island: 3D pine trees, desert palms, glowing mushrooms
//  - Animated cascading blue waterfalls & drifting 3D fluffy clouds below the islands
//  - Mario landmarks: Green Warp Pipes, bobbing '?' Blocks, Victory Flagpoles & Castles
//  - Wide 3D arched starlight bridges & animated hero walking across bridges
//  - Commercial hover preview card showing stage details on hover
// =========================================================================

window.StarWish3DWorld = (() => {
  let canvas = null;
  let ctx = null;
  let rafId = null;
  let active = false;

  // 3D Camera state
  let camYaw = -0.32;
  let camPitch = 0.42;
  let camDist = 920;
  let autoOrbit = true;
  let dragging = false;
  let dragStartX = 0, dragStartY = 0, movedDist = 0;

  let worldNodes = [];
  let storyTheme = "csharp";
  let highestCleared = 0;
  let hoveredLvl = -1;
  let onIslandClickCb = null;

  let heroPos = { x: 0, y: 0, z: 0 };
  let heroLvl = 1;
  let walkAnim = null;
  let sparkles3D = [];
  let ambientStars3D = [];
  let clouds3D = [];
  let time = 0;

  // Expansive commercial-scale 10-island 3D archipelago layout (x, y, z)
  const SPIRAL_3D_COORDS = {
    1:  { x: -370, y:  125, z:  220 },
    2:  { x: -185, y:  102, z:  285 },
    3:  { x:   55, y:   78, z:  265 },
    4:  { x:  265, y:   50, z:  165 },
    5:  { x:  360, y:   20, z:  -20 }, // Mid-Boss Fortress Land
    6:  { x:  255, y:  -12, z: -215 },
    7:  { x:   40, y:  -44, z: -280 },
    8:  { x: -185, y:  -72, z: -225 },
    9:  { x: -270, y: -102, z:  -55 },
    10: { x:    0, y: -155, z:    0 }  // Final Boss Sky Castle Peak!
  };

  const THEME_PALETTE = {
    csharp: {
      worldNum: 1, banner: "🌟 WORLD 1 · C# STARLIGHT GRASSLANDS",
      top: "#3bb84e", topLight: "#5ce06e", topCleared: "#2ec4b6",
      rim: "#a2ff96", cliffA: "#a35e2e", cliffB: "#6e3c1b", cliffDeep: "#472510",
      bridge: "#ffd86b", water: "#5cd6ff", treeType: "pine"
    },
    sql: {
      worldNum: 2, banner: "🏜️ WORLD 2 · SQL GOLDEN DESERT KINGDOM",
      top: "#e6b03c", topLight: "#ffd266", topCleared: "#2ec4b6",
      rim: "#fff099", cliffA: "#ad6726", cliffB: "#784216", cliffDeep: "#4a270c",
      bridge: "#ffd86b", water: "#4cc9f0", treeType: "palm"
    },
    python: {
      worldNum: 3, banner: "🍄 WORLD 3 · PYTHON EMERALD MUSHROOM FOREST",
      top: "#29a36a", topLight: "#4ce098", topCleared: "#38d9a9",
      rim: "#88ffca", cliffA: "#6b4738", cliffB: "#472d23", cliffDeep: "#2b1a14",
      bridge: "#6ef3ba", water: "#64dfdf", treeType: "mushroom"
    }
  };

  function initEnvironment() {
    ambientStars3D = Array.from({ length: 150 }, () => {
      const a = Math.random() * Math.PI * 2;
      const rad = 360 + Math.random() * 380;
      return {
        x: Math.cos(a) * rad,
        y: (Math.random() - 0.5) * 440,
        z: Math.sin(a) * rad,
        size: Math.random() * 2.2 + 0.8,
        phase: Math.random() * Math.PI * 2
      };
    });

    clouds3D = Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      const rad = 180 + (i % 3) * 150;
      return {
        x: Math.cos(a) * rad,
        y: 165 + (i % 3) * 35,
        z: Math.sin(a) * rad,
        size: 38 + (i % 3) * 16,
        speed: 0.0008 + (i % 4) * 0.0003
      };
    });
  }

  function project(x, y, z) {
    const cosY = Math.cos(camYaw), sinY = Math.sin(camYaw);
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;

    const cosP = Math.cos(camPitch), sinP = Math.sin(camPitch);
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;

    // Responsive FOV: automatically scales smoothly for mobile portrait screens!
    const widthRatio = Math.min(1, canvas.width / 860);
    const effectiveDist = camDist + (1 - widthRatio) * 520;
    const depth = z2 + effectiveDist;
    const fov = 780 * (0.58 + 0.42 * widthRatio);
    const scale = fov / Math.max(140, depth);
    return {
      sx: canvas.width * 0.5 + x1 * scale,
      sy: canvas.height * 0.54 + y2 * scale,
      scale,
      depth
    };
  }

  function getBridgePoint(lvlA, lvlB, t) {
    const a = SPIRAL_3D_COORDS[lvlA];
    const b = SPIRAL_3D_COORDS[lvlB];
    const archHeight = 36 * Math.sin(Math.PI * t);
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t - archHeight,
      z: a.z + (b.z - a.z) * t
    };
  }

  function draw3DCloud(cloud) {
    const p = project(cloud.x, cloud.y, cloud.z);
    const r = cloud.size * p.scale;
    ctx.save();
    ctx.fillStyle = "rgba(210, 228, 255, 0.16)";
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, r * 0.65, 0, Math.PI * 2);
    ctx.arc(p.sx - r * 0.55, p.sy + r * 0.15, r * 0.48, 0, Math.PI * 2);
    ctx.arc(p.sx + r * 0.58, p.sy + r * 0.12, r * 0.50, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBiomeTree(wx, wy, wz, treeType) {
    const p = project(wx, wy, wz);
    const s = p.scale;
    if (treeType === "pine") {
      // Trunk
      ctx.fillStyle = "#6e3c1b";
      ctx.fillRect(p.sx - 2.5 * s, p.sy - 8 * s, 5 * s, 9 * s);
      // 2-tier Pine foliage
      ctx.fillStyle = "#1e7e34";
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy - 28 * s);
      ctx.lineTo(p.sx - 11 * s, p.sy - 9 * s);
      ctx.lineTo(p.sx + 11 * s, p.sy - 9 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#2ecc71";
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy - 34 * s);
      ctx.lineTo(p.sx - 8 * s, p.sy - 18 * s);
      ctx.lineTo(p.sx + 8 * s, p.sy - 18 * s);
      ctx.closePath();
      ctx.fill();
    } else if (treeType === "palm") {
      // Golden Desert Palm / Pillar
      ctx.strokeStyle = "#8c5220";
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy);
      ctx.quadraticCurveTo(p.sx + 4 * s, p.sy - 14 * s, p.sx + 2 * s, p.sy - 24 * s);
      ctx.stroke();
      ctx.fillStyle = "#4ec95b";
      for (let a = -1; a <= 1; a++) {
        ctx.beginPath();
        ctx.ellipse(p.sx + 2 * s + a * 8 * s, p.sy - 24 * s, 9 * s, 3.5 * s, a * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Glowing Mario Mushroom!
      ctx.fillStyle = "#fff1d0";
      ctx.fillRect(p.sx - 3.5 * s, p.sy - 11 * s, 7 * s, 11 * s);
      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath();
      ctx.arc(p.sx, p.sy - 12 * s, 10 * s, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(p.sx - 4 * s, p.sy - 16 * s, 2.2 * s, 0, Math.PI * 2);
      ctx.arc(p.sx + 4 * s, p.sy - 15 * s, 2.0 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw3DIsland(node, pal) {
    const bob = Math.sin(time * 1.6 + node.lvl * 0.85) * 5.5;
    const cx = node.x, cy = node.y + bob, cz = node.z;
    const baseRadius = node.isBoss ? 86 : 68;
    const turfThick = node.isBoss ? 14 : 11;
    const cliffDepth = node.isBoss ? 58 : 44;
    const sides = 10;

    // Organic lobed island landmass contour
    const topPts = [];
    const turfPts = [];
    const midPts = [];
    for (let i = 0; i < sides; i++) {
      const ang = (i / sides) * Math.PI * 2 + 0.2;
      const organic = 1 + 0.13 * Math.sin(i * 2.3 + node.lvl);
      const r = baseRadius * organic;
      topPts.push(project(cx + Math.cos(ang) * r, cy, cz + Math.sin(ang) * r));
      turfPts.push(project(cx + Math.cos(ang) * (r * 0.96), cy + turfThick, cz + Math.sin(ang) * (r * 0.96)));
      midPts.push(project(cx + Math.cos(ang) * (r * 0.66), cy + turfThick + cliffDepth * 0.55, cz + Math.sin(ang) * (r * 0.66)));
    }
    const tipPt = project(cx, cy + turfThick + cliffDepth, cz);
    const centerTop = project(cx, cy, cz);

    // Hit circle for pointer interaction
    node._screenX = centerTop.sx;
    node._screenY = centerTop.sy;
    node._screenR = baseRadius * centerTop.scale * 0.95;

    // 1. Deep Tapered Floating Rock Cone
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      ctx.beginPath();
      ctx.moveTo(midPts[i].sx, midPts[i].sy);
      ctx.lineTo(midPts[next].sx, midPts[next].sy);
      ctx.lineTo(tipPt.sx, tipPt.sy);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? pal.cliffB : pal.cliffDeep;
      ctx.fill();
    }

    // 2. Upper Earth Cliff Strata
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      ctx.beginPath();
      ctx.moveTo(turfPts[i].sx, turfPts[i].sy);
      ctx.lineTo(turfPts[next].sx, turfPts[next].sy);
      ctx.lineTo(midPts[next].sx, midPts[next].sy);
      ctx.lineTo(midPts[i].sx, midPts[i].sy);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? pal.cliffA : pal.cliffB;
      ctx.fill();
    }

    // 3. Lush Turf Overhang Rim
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      ctx.beginPath();
      ctx.moveTo(topPts[i].sx, topPts[i].sy);
      ctx.lineTo(topPts[next].sx, topPts[next].sy);
      ctx.lineTo(turfPts[next].sx, turfPts[next].sy);
      ctx.lineTo(turfPts[i].sx, turfPts[i].sy);
      ctx.closePath();
      ctx.fillStyle = node.isBoss ? "#591d52" : (i % 2 === 0 ? "#288c3a" : "#1f7330");
      ctx.fill();
    }

    // 4. Cascading Animated Waterfall on selected islands!
    if (node.lvl === 1 || node.lvl === 4 || node.lvl === 7 || node.lvl === 9) {
      const wfTop = project(cx + baseRadius * 0.35, cy + 4, cz + baseRadius * 0.55);
      const wfBot = project(cx + baseRadius * 0.35, cy + cliffDepth + 42, cz + baseRadius * 0.55);
      const wGrad = ctx.createLinearGradient(wfTop.sx, wfTop.sy, wfBot.sx, wfBot.sy);
      wGrad.addColorStop(0, "rgba(110, 230, 255, 0.88)");
      wGrad.addColorStop(0.7, "rgba(80, 195, 255, 0.45)");
      wGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.save();
      ctx.strokeStyle = wGrad;
      ctx.lineWidth = Math.max(4, 9 * centerTop.scale);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(wfTop.sx, wfTop.sy);
      ctx.lineTo(wfBot.sx, wfBot.sy);
      ctx.stroke();
      // Animated foam droplets
      const dropT = (time * 1.4 + node.lvl) % 1;
      const dx = wfTop.sx + (wfBot.sx - wfTop.sx) * dropT;
      const dy = wfTop.sy + (wfBot.sy - wfTop.sy) * dropT;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(dx, dy, 3 * centerTop.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Lush Island Top Plateau with Sunlit Gradient
    ctx.save();
    ctx.beginPath();
    topPts.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy));
    ctx.closePath();

    const isHovered = hoveredLvl === node.lvl;
    const topGrad = ctx.createRadialGradient(
      centerTop.sx - 12 * centerTop.scale, centerTop.sy - 8 * centerTop.scale, 4,
      centerTop.sx, centerTop.sy, baseRadius * centerTop.scale
    );
    if (node.locked) {
      topGrad.addColorStop(0, "#46526e");
      topGrad.addColorStop(1, "#242c42");
    } else if (node.isBoss) {
      topGrad.addColorStop(0, node.cleared ? "#48d6b2" : "#9e2d82");
      topGrad.addColorStop(1, node.cleared ? "#23806a" : "#4f1448");
    } else if (node.cleared) {
      topGrad.addColorStop(0, "#5ce6c8");
      topGrad.addColorStop(1, pal.topCleared);
    } else {
      topGrad.addColorStop(0, pal.topLight);
      topGrad.addColorStop(1, pal.top);
    }

    ctx.fillStyle = topGrad;
    if (!node.locked && (node.isFrontier || isHovered)) {
      ctx.shadowColor = isHovered ? "#ffffff" : "#ffd86b";
      ctx.shadowBlur = isHovered ? 28 : 20;
    }
    ctx.fill();
    ctx.lineWidth = !node.locked && (isHovered || node.isFrontier) ? 3.2 : 1.5;
    ctx.strokeStyle = node.locked ? "rgba(180,195,225,0.3)" : (isHovered ? "#ffffff" : (node.isFrontier ? "#ffd86b" : pal.rim));
    ctx.stroke();
    ctx.restore();

    // 6. Plant Mini 3D Biome Trees / Mushrooms around the Island Land!
    drawBiomeTree(cx - baseRadius * 0.52, cy - 1, cz - baseRadius * 0.25, pal.treeType);
    drawBiomeTree(cx + baseRadius * 0.48, cy - 1, cz - baseRadius * 0.30, pal.treeType);
    if (!node.isBoss) {
      drawBiomeTree(cx - baseRadius * 0.36, cy - 1, cz + baseRadius * 0.38, pal.treeType);
    }

    // 7. Central Mario Landmark (Fortress Castle / Flagpole / Green Warp Pipe / '?' Block)
    const s = centerTop.scale;
    // Soft ground contact shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
    ctx.beginPath();
    ctx.ellipse(centerTop.sx, centerTop.sy + 2 * s, 22 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    if (node.locked) {
      const lockBob = Math.sin(time * 3 + node.lvl) * 3 * s;
      ctx.font = `${Math.max(18, Math.round(28 * s))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(220, 230, 255, 0.92)";
      ctx.fillText("🔒", centerTop.sx, centerTop.sy - 20 * s + lockBob);
    } else if (node.isBoss) {
      const cw = 42 * s, ch = 36 * s;
      ctx.fillStyle = "#525b76";
      ctx.fillRect(centerTop.sx - cw / 2, centerTop.sy - ch - 4 * s, cw, ch);
      ctx.fillStyle = "#262b3d";
      ctx.beginPath();
      ctx.arc(centerTop.sx, centerTop.sy - 4 * s, 10 * s, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#8a96ba";
      for (let b = -1; b <= 1; b++) {
        ctx.fillRect(centerTop.sx + b * 14 * s - 4.5 * s, centerTop.sy - ch - 12 * s, 9 * s, 8 * s);
      }
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      ctx.moveTo(centerTop.sx, centerTop.sy - ch - 12 * s);
      ctx.lineTo(centerTop.sx, centerTop.sy - ch - 34 * s);
      ctx.stroke();
      ctx.fillStyle = node.cleared ? "#ffd86b" : "#ff4d6d";
      ctx.beginPath();
      ctx.moveTo(centerTop.sx, centerTop.sy - ch - 34 * s);
      ctx.lineTo(centerTop.sx + 20 * s, centerTop.sy - ch - 27 * s);
      ctx.lineTo(centerTop.sx, centerTop.sy - ch - 20 * s);
      ctx.fill();
    } else if (node.cleared) {
      ctx.strokeStyle = "#f0f5ff";
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(centerTop.sx - 10 * s, centerTop.sy);
      ctx.lineTo(centerTop.sx - 10 * s, centerTop.sy - 44 * s);
      ctx.stroke();
      ctx.fillStyle = "#ffd86b";
      ctx.beginPath();
      ctx.arc(centerTop.sx - 10 * s, centerTop.sy - 45 * s, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#57e6a8";
      ctx.beginPath();
      ctx.moveTo(centerTop.sx - 10 * s, centerTop.sy - 42 * s);
      ctx.lineTo(centerTop.sx + 14 * s, centerTop.sy - 34 * s);
      ctx.lineTo(centerTop.sx - 10 * s, centerTop.sy - 26 * s);
      ctx.fill();
    } else if (node.lvl % 2 === 0) {
      const pw = 24 * s, ph = 24 * s;
      ctx.fillStyle = "#22b14c";
      ctx.fillRect(centerTop.sx - pw / 2, centerTop.sy - ph, pw, ph);
      ctx.fillStyle = "#42e362";
      ctx.fillRect(centerTop.sx - pw * 0.68, centerTop.sy - ph - 8 * s, pw * 1.36, 9 * s);
      ctx.strokeStyle = "#0e5422";
      ctx.lineWidth = 1.6 * s;
      ctx.strokeRect(centerTop.sx - pw * 0.68, centerTop.sy - ph - 8 * s, pw * 1.36, 9 * s);
    } else {
      const qSize = 26 * s;
      const qBob = Math.sin(time * 4 + node.lvl) * 3.5 * s;
      ctx.fillStyle = "#ffb830";
      ctx.strokeStyle = "#7a4105";
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.roundRect(centerTop.sx - qSize / 2, centerTop.sy - qSize - 12 * s + qBob, qSize, qSize, 5 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff8dc";
      ctx.font = `900 ${Math.max(12, Math.round(17 * s))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("?", centerTop.sx, centerTop.sy - qSize / 2 - 11 * s + qBob);
    }

    // 8. Commercial Stage Nameplate & Star Medallions
    const labelY = centerTop.sy + 26 * s;
    const badgeText = `${node.locked ? "🔒 " : ""}${pal.worldNum}-${node.lvl} ${node.title}`;
    ctx.font = `bold ${Math.max(11, Math.round(13 * s))}px 'Noto Sans TC', sans-serif`;
    const tw = ctx.measureText(badgeText).width + 18;
    const bh = Math.max(20, Math.round(23 * s));

    ctx.fillStyle = node.locked ? "rgba(12, 16, 32, 0.78)" : "rgba(10, 16, 42, 0.90)";
    ctx.beginPath();
    ctx.roundRect(centerTop.sx - tw / 2, labelY - bh / 2, tw, bh, 10);
    ctx.fill();
    ctx.strokeStyle = node.locked ? "rgba(180,195,225,0.22)" : (node.isFrontier ? "#ffd86b" : "rgba(255,224,140,0.42)");
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = node.locked ? "#9aa8c7" : (node.isBoss ? "#ffb8b8" : "#fff9e0");
    ctx.fillText(badgeText, centerTop.sx, labelY + 1);

    if (node.stars > 0) {
      ctx.fillStyle = "#ffd86b";
      ctx.font = `${Math.max(10, Math.round(12 * s))}px sans-serif`;
      ctx.fillText("★".repeat(node.stars) + "☆".repeat(3 - node.stars), centerTop.sx, labelY + bh * 0.92);
    }
  }

  function draw3DBridges(pal) {
    for (let lvl = 1; lvl < 10; lvl++) {
      const lit = lvl <= highestCleared;
      const segs = 16;

      // Bridge glowing deck
      ctx.beginPath();
      for (let s = 0; s <= segs; s++) {
        const pt3 = getBridgePoint(lvl, lvl + 1, s / segs);
        const p2 = project(pt3.x, pt3.y, pt3.z);
        if (s === 0) ctx.moveTo(p2.sx, p2.sy);
        else ctx.lineTo(p2.sx, p2.sy);
      }
      ctx.save();
      ctx.strokeStyle = lit ? pal.bridge : "rgba(255, 255, 255, 0.28)";
      ctx.lineWidth = lit ? 7 : 4;
      if (!lit) ctx.setLineDash([10, 8]);
      if (lit) {
        ctx.shadowColor = pal.bridge;
        ctx.shadowBlur = 16;
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  function draw3DHero() {
    const hop = walkAnim ? Math.abs(Math.sin(time * 14)) * 18 : Math.sin(time * 2.5) * 4;
    const p = project(heroPos.x, heroPos.y - 38 - hop, heroPos.z);

    ctx.save();
    ctx.fillStyle = "rgba(255, 216, 107, 0.34)";
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy + 24 * p.scale, 22 * p.scale, 9 * p.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `${Math.max(26, Math.round(40 * p.scale))}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#ffd86b";
    ctx.shadowBlur = 16;
    ctx.fillText("🧑‍💻", p.sx, p.sy);
    ctx.restore();
  }

  function updateHoverCard(node, pal) {
    const card = document.getElementById("islandHoverCard");
    if (!card) return;
    if (!node) {
      card.classList.add("hidden");
      return;
    }
    card.classList.remove("hidden");
    document.getElementById("hoverStageCode").textContent =
      node.locked
        ? `🔒 LOCKED · STAGE ${pal.worldNum}-${node.lvl}`
        : (node.isBoss ? `WORLD ${pal.worldNum}-${node.lvl} · BOSS CASTLE` : `STAGE ${pal.worldNum}-${node.lvl}`);
    document.getElementById("hoverStageTitle").textContent = `${node.locked ? "🔒" : node.icon} ${node.title}`;
    document.getElementById("hoverStageType").textContent = node.type || "";
    document.getElementById("hoverStageStars").textContent = node.locked
      ? `Clear Stage ${pal.worldNum}-${node.lvl - 1} first to unlock!`
      : `${"★".repeat(node.stars) + "☆".repeat(3 - node.stars)} · Click island to enter!`;
  }

  function drawScenarioBackdrop(pal) {
    const w = canvas.width, h = canvas.height;

    if (storyTheme === "csharp") {
      // STORY 1 SCENARIO: Sapphire Starlight Sky + Ringed Crystal Planet + Soft Clouds
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#0b1442");
      sky.addColorStop(0.55, "#192d75");
      sky.addColorStop(1, "#0d1b4a");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Glowing Ringed Planet (Saturn) in upper-left sky
      const px = w * 0.16, py = h * 0.22;
      const pg = ctx.createRadialGradient(px - 10, py - 10, 6, px, py, 56);
      pg.addColorStop(0, "#b8e4ff");
      pg.addColorStop(0.55, "#4c88e8");
      pg.addColorStop(1, "rgba(25, 45, 117, 0)");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, 56, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.28);
      ctx.strokeStyle = "rgba(180, 232, 255, 0.58)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 62, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (storyTheme === "sql") {
      // STORY 2 SCENARIO: Golden Desert Sunset Sky + Solar Eclipse + Horizon Pyramids + Sand Dust
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#1c103b");
      sky.addColorStop(0.48, "#5e2750");
      sky.addColorStop(0.82, "#b85d28");
      sky.addColorStop(1, "#3b1c12");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Giant Glowing Desert Sun
      const sx = w * 0.80, sy = h * 0.24;
      const sg = ctx.createRadialGradient(sx, sy, 14, sx, sy, 105);
      sg.addColorStop(0, "rgba(255, 244, 190, 0.92)");
      sg.addColorStop(0.4, "rgba(255, 178, 60, 0.35)");
      sg.addColorStop(1, "rgba(255, 140, 40, 0)");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, 105, 0, Math.PI * 2);
      ctx.fill();

      // Golden Desert Pyramids Silhouette along the lower horizon
      ctx.fillStyle = "rgba(58, 26, 14, 0.65)";
      const pyramids = [
        { x: w * 0.14, base: 180, height: 105 },
        { x: w * 0.32, base: 120, height: 72 },
        { x: w * 0.84, base: 210, height: 120 }
      ];
      pyramids.forEach(pm => {
        ctx.beginPath();
        ctx.moveTo(pm.x, h - pm.height);
        ctx.lineTo(pm.x - pm.base / 2, h);
        ctx.lineTo(pm.x + pm.base / 2, h);
        ctx.closePath();
        ctx.fill();
      });

      // Shimmering Golden Sand Particles
      ctx.fillStyle = "rgba(255, 224, 140, 0.45)";
      for (let i = 0; i < 24; i++) {
        const dx = ((i * 87 + time * 32) % w);
        const dy = h - 25 - ((i * 53 + Math.sin(time + i) * 20) % 160);
        ctx.beginPath();
        ctx.arc(dx, dy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // STORY 3 SCENARIO: Enchanted Emerald Forest Night + Aurora Ribbons + Twin Moons + Dancing Fireflies
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#051923");
      sky.addColorStop(0.5, "#0d3b3e");
      sky.addColorStop(1, "#07211d");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Undulating Emerald Aurora Ribbons
      ctx.save();
      for (let r = 0; r < 2; r++) {
        ctx.beginPath();
        ctx.moveTo(0, h * 0.24 + r * 35);
        for (let x = 0; x <= w; x += 40) {
          const y = h * (0.20 + r * 0.08) + Math.sin(x * 0.008 + time * (1.2 + r * 0.4)) * 28;
          ctx.lineTo(x, y);
        }
        ctx.strokeStyle = r === 0 ? "rgba(87, 230, 168, 0.24)" : "rgba(100, 223, 223, 0.18)";
        ctx.lineWidth = 26;
        ctx.stroke();
      }
      ctx.restore();

      // Enchanted Forest Silhouette along bottom horizon
      ctx.fillStyle = "rgba(6, 26, 22, 0.72)";
      for (let tx = 20; tx < w; tx += 52) {
        const th = 52 + ((tx * 17) % 45);
        ctx.beginPath();
        ctx.moveTo(tx, h - th);
        ctx.lineTo(tx - 24, h);
        ctx.lineTo(tx + 24, h);
        ctx.closePath();
        ctx.fill();
      }

      // Bright Dancing Forest Fireflies
      for (let i = 0; i < 28; i++) {
        const fx = (i * 71 + Math.sin(time * 0.9 + i) * 45 + w) % w;
        const fy = (i * 47 + Math.cos(time * 1.1 + i * 2) * 35 + h) % h;
        const glow = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.4 + i));
        ctx.fillStyle = `rgba(170, 255, 130, ${glow})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function tick() {
    if (!active || !canvas || !ctx) return;
    time += 0.016;
    if (autoOrbit && !dragging) camYaw += 0.0020;

    if (walkAnim) {
      walkAnim.t += 0.016 / walkAnim.duration;
      const clamped = Math.min(1, walkAnim.t);
      const stepCount = Math.abs(walkAnim.to - walkAnim.from);
      const dir = walkAnim.to > walkAnim.from ? 1 : -1;
      const scaled = clamped * stepCount;
      const segIdx = Math.min(stepCount - 1, Math.floor(scaled));
      const segFrac = scaled - segIdx;
      heroPos = getBridgePoint(walkAnim.from + segIdx * dir, walkAnim.from + (segIdx + 1) * dir, segFrac);

      if (Math.random() < 0.5) {
        sparkles3D.push({ x: heroPos.x, y: heroPos.y - 12, z: heroPos.z, vy: -1.1, life: 1 });
      }
      if (clamped >= 1) {
        const done = walkAnim.onDone;
        heroLvl = walkAnim.to;
        const fp = SPIRAL_3D_COORDS[heroLvl];
        heroPos = { x: fp.x, y: fp.y, z: fp.z };
        walkAnim = null;
        if (done) done();
      }
    } else {
      const c = SPIRAL_3D_COORDS[heroLvl] || SPIRAL_3D_COORDS[1];
      heroPos = { x: c.x, y: c.y, z: c.z };
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const pal = THEME_PALETTE[storyTheme] || THEME_PALETTE.csharp;

    // 0. Story-Specific Scenic Backdrop (Ringed Planet / Desert Pyramids / Emerald Aurora Forest)
    drawScenarioBackdrop(pal);

    // 1. Background 3D stars
    for (const st of ambientStars3D) {
      const p = project(st.x, st.y, st.z);
      const a = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(time * 2 + st.phase));
      ctx.fillStyle = `rgba(225, 240, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, Math.max(0.8, st.size * p.scale * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Drifting 3D clouds beneath the archipelago
    for (const cl of clouds3D) {
      const cosA = Math.cos(cl.speed), sinA = Math.sin(cl.speed);
      const nx = cl.x * cosA - cl.z * sinA;
      const nz = cl.x * sinA + cl.z * cosA;
      cl.x = nx; cl.z = nz;
      draw3DCloud(cl);
    }

    // 3. Wide 3D bridges
    draw3DBridges(pal);

    // 4. Depth-sorted sculpted 3D floating island lands + Hero
    const sorted = [...worldNodes].sort((a, b) => project(b.x, b.y, b.z).depth - project(a.x, a.y, a.z).depth);
    const heroDepth = project(heroPos.x, heroPos.y, heroPos.z).depth;
    let heroDrawn = false;
    for (const node of sorted) {
      if (!heroDrawn && project(node.x, node.y, node.z).depth < heroDepth) {
        draw3DHero();
        heroDrawn = true;
      }
      draw3DIsland(node, pal);
    }
    if (!heroDrawn) draw3DHero();

    // 5. 3D Stardust walk trail
    for (let i = sparkles3D.length - 1; i >= 0; i--) {
      const sp = sparkles3D[i];
      sp.y += sp.vy;
      sp.life -= 0.025;
      if (sp.life <= 0) { sparkles3D.splice(i, 1); continue; }
      const p = project(sp.x, sp.y, sp.z);
      ctx.fillStyle = `rgba(255, 232, 140, ${sp.life})`;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 4.5 * p.scale * sp.life, 0, Math.PI * 2);
      ctx.fill();
    }

    rafId = requestAnimationFrame(tick);
  }

  function resizeCanvas() {
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.max(300, Math.floor(rect.width));
    canvas.height = Math.max(360, Math.floor(rect.height) || (window.innerWidth <= 820 ? 430 : 600));
  }

  function bindEvents() {
    canvas.addEventListener("pointerdown", e => {
      dragging = true; movedDist = 0; dragStartX = e.clientX; dragStartY = e.clientY;
    });

    window.addEventListener("pointermove", e => {
      if (!active || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (dragging) {
        const dx = e.clientX - dragStartX, dy = e.clientY - dragStartY;
        movedDist += Math.hypot(dx, dy);
        camYaw += dx * 0.0075;
        camPitch = Math.max(0.15, Math.min(1.02, camPitch + dy * 0.0055));
        dragStartX = e.clientX; dragStartY = e.clientY;
        autoOrbit = false;
      } else {
        let hitNode = null, bestDepth = Infinity;
        for (const n of worldNodes) {
          if (Math.hypot(mx - (n._screenX || -999), my - (n._screenY || -999)) <= (n._screenR || 45)) {
            const d = project(n.x, n.y, n.z).depth;
            if (d < bestDepth) { bestDepth = d; hitNode = n; }
          }
        }
        hoveredLvl = hitNode ? hitNode.lvl : -1;
        canvas.style.cursor = hitNode ? (hitNode.locked ? "not-allowed" : "pointer") : "grab";
        updateHoverCard(hitNode, THEME_PALETTE[storyTheme] || THEME_PALETTE.csharp);
      }
    });

    window.addEventListener("pointerup", e => {
      if (!dragging) return;
      dragging = false;
      if (movedDist < 8 && active) {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        let hit = -1, bestDepth = Infinity;
        for (const n of worldNodes) {
          if (Math.hypot(mx - (n._screenX || -999), my - (n._screenY || -999)) <= (n._screenR || 48)) {
            const d = project(n.x, n.y, n.z).depth;
            if (d < bestDepth) { bestDepth = d; hit = n.lvl; }
          }
        }
        if (hit > 0 && onIslandClickCb) onIslandClickCb(hit);
      }
    });

    canvas.addEventListener("wheel", e => {
      e.preventDefault();
      camDist = Math.max(600, Math.min(1280, camDist + e.deltaY * 0.4));
    }, { passive: false });

    window.addEventListener("resize", resizeCanvas);
  }

  return {
    init(canvasEl, onIslandClick) {
      canvas = canvasEl;
      ctx = canvas.getContext("2d");
      onIslandClickCb = onIslandClick;
      initEnvironment();
      resizeCanvas();
      bindEvents();
    },
    setActive(isActive) {
      active = isActive;
      if (active) {
        resizeCanvas();
        if (!rafId) rafId = requestAnimationFrame(tick);
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    updateData({ story, nodes, highestClearedLvl, currentHeroLvl }) {
      storyTheme = story;
      highestCleared = highestClearedLvl;
      const pal = THEME_PALETTE[story] || THEME_PALETTE.csharp;
      const bannerEl = document.getElementById("worldBannerRibbon");
      if (bannerEl) bannerEl.textContent = pal.banner;

      worldNodes = nodes.map(n => ({ ...n, ...SPIRAL_3D_COORDS[n.lvl] }));
      if (!walkAnim) heroLvl = currentHeroLvl || 1;
    },
    walkHero(fromLvl, toLvl, onDone) {
      heroLvl = fromLvl;
      const dist = Math.max(1, Math.abs(toLvl - fromLvl));
      walkAnim = { from: fromLvl, to: toLvl, t: 0, duration: Math.min(2.2, 0.75 * dist), onDone };
    },
    zoom(delta) { camDist = Math.max(600, Math.min(1280, camDist + delta)); },
    toggleAutoOrbit() { autoOrbit = !autoOrbit; return autoOrbit; },
    resetCamera() { camYaw = -0.32; camPitch = 0.42; camDist = 920; autoOrbit = true; }
  };
})();
