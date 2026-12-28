// Dessine le podium d'une partie d'Immersion, puis le partage en image.
// Le résultat est après le « # » de l'adresse : le navigateur ne l'envoie jamais au site, tout se passe sur ce téléphone.
(async () => {
  "use strict";
  const $ = id => document.getElementById(id);
  const WIDTH = 1080, HEIGHT = 1920, SIDE = 60;
  const FOAM = "#f5fbff", MIST = "#c4dae6", SUN = "#ffd166", INK = "#06182b", ABYSS = "#041222";
  const FLEET = {
    swordfish: ["Espadon", "#4db5ff", "M12 1 22 12 12 23 2 12z"],
    moray: ["Murène", "#ffc145", "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z"],
    narwhal: ["Narval", "#f4efe3", "M.5 9C4 2.5 8 2.5 12 7s8 4.500 11.500-1v4.500C20 16 16 16 12 11.500S4 7 .5 13.500zM.5 17.500C4 11 8 11 12 15.500s8 4.500 11.500-1V19c-3.500 5.500-7.500 5.500-11.500 1S4 15.500.5 22z"],
    octopus: ["Poulpe", "#ff6f61", "M12 2 23.500 22H.5z"],
    anglerfish: ["Baudroie", "#4fe0b0", "M4.500 3h15A1.500 1.500 0 0 1 21 4.500v15a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 19.500v-15A1.500 1.500 0 0 1 4.500 3z"],
    crab: ["Crabe", "#c79bff", "M8 1.500h8V8h6.500v8H16v6.500H8V16H1.500V8H8z"],
  };

  function read() {
    const code = location.hash.slice(1).replace(/-/g, "+").replace(/_/g, "/");
    const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code), letter => letter.charCodeAt(0))));
    const teams = data.teams.filter(team => Object.hasOwn(FLEET, team.id)).slice(0, 6).map(team => ({
      id: team.id, depth: Math.trunc(Number(team.depth)) || 0, title: String(team.title ?? "").slice(0, 40),
      crew: (Array.isArray(team.crew) ? team.crew : []).slice(0, 16).map(name => String(name).slice(0, 24)).join(", "),
    }));
    const winners = data.winners.filter(id => teams.some(team => team.id === id));
    if (data.v !== 1 || !teams.length || !winners.length) throw new Error("lien illisible");
    return { teams, winners, badge: data.badge === true };
  }

  const load = source => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = source;
  });

  async function draw({ teams, winners, badge }) {
    const [submarines, store] = await Promise.all([Promise.all(winners.map(id => load(`podium/${id}.webp`))), badge ? load("podium/app-store.svg") : null]);
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const pen = canvas.getContext("2d");
    const font = (size, weight) => { pen.font = `${weight} ${size}px ui-rounded, "SF Pro Rounded", system-ui, Roboto, sans-serif`; };
    // Écrit une ligne centrée sur `y`. Trop longue, elle rétrécit jusqu'à `least`, puis se coupe.
    function write(text, x, y, size, weight, color, { align = "left", room = WIDTH - 2 * SIDE, least = size } = {}) {
      font(size, weight);
      while (size > least && pen.measureText(text).width > room) font(--size, weight);
      if (pen.measureText(text).width > room) {
        while (text.length > 1 && pen.measureText(text + "…").width > room) text = [...text].slice(0, -1).join("");
        text = text.trimEnd().replace(/,$/, "") + "…";
      }
      pen.textAlign = align;
      pen.textBaseline = "alphabetic";
      pen.fillStyle = color;
      pen.fillText(text, x, y + size * 0.355);
      return pen.measureText(text).width;
    }
    const centered = (text, y, size, weight, color, options) => write(text, WIDTH / 2, y, size, weight, color, { align: "center", ...options });

    // L'eau, de la surface aux abysses.
    const water = pen.createLinearGradient(0, 0, 0, HEIGHT);
    for (const [stop, color] of [[0, "#1c8fa8"], [0.25, "#0e5f86"], [0.6, "#0a3358"], [1, ABYSS]]) water.addColorStop(stop, color);
    pen.fillStyle = water;
    pen.fillRect(0, 0, WIDTH, HEIGHT);
    const light = pen.createLinearGradient(0, 0, 0, 1150);
    light.addColorStop(0, "rgb(255 255 255 / .16)");
    light.addColorStop(1, "rgb(255 255 255 / 0)");
    for (const [x, width, lean] of [[140, 120, -160], [430, 190, -60], [760, 140, 70], [980, 110, 190]]) {
      pen.beginPath();
      pen.moveTo(x, 0); pen.lineTo(x + width, 0); pen.lineTo(x + width * 2 + lean, 1150); pen.lineTo(x - width + lean, 1150);
      pen.closePath();
      pen.fillStyle = light;
      pen.fill();
    }
    pen.lineWidth = 3;
    for (const [x, y, radius] of [[90, 420, 22], [150, 350, 12], [985, 520, 26], [930, 440, 14], [1010, 390, 9], [62, 1810, 20], [1022, 1800, 24], [1030, 1640, 12], [50, 1650, 10]]) {
      pen.beginPath();
      pen.arc(x, y, radius, 0, 2 * Math.PI);
      pen.fillStyle = "rgb(255 255 255 / .1)";
      pen.strokeStyle = "rgb(255 255 255 / .45)";
      pen.fill();
      pen.stroke();
    }

    const isDense = teams.length > 4, isAlone = winners.length === 1;
    const crew = isAlone ? teams.find(team => team.id === winners[0]).crew : "";
    const row = isDense ? 98 : 116, top = isDense ? 120 : 150, bottom = HEIGHT - (isDense ? 160 : 190);
    const box = isAlone ? (isDense ? 480 : 620) : (920 - 20 * (winners.length - 1)) / winners.length;
    const boxHeight = isAlone ? (isDense ? 260 : 336) : 270, nameSize = isDense ? 126 : 150;
    const blocks = { header: 116, champions: boxHeight + 24 + 52 + nameSize * 1.19 + (crew ? 50 : 0), ranking: teams.length * (row + 14) - 14, footer: badge ? 166 : 104 };
    const gap = (bottom - top - Object.values(blocks).reduce((sum, height) => sum + height)) / 3;

    // L'en-tête, lettre par lettre : toutes les versions de Safari n'espacent pas les lettres d'un dessin.
    let y = top;
    font(64, 900);
    const letters = [..."IMMERSION"], widths = letters.map(letter => pen.measureText(letter).width + 10);
    let x = (WIDTH - widths.reduce((sum, width) => sum + width) + 10) / 2;
    letters.forEach((letter, index) => { write(letter, x, y + 38, 64, 900, FOAM); x += widths[index]; });
    centered("Le quiz de soirée sous-marin", y + 96, 34, 600, MIST);

    y += blocks.header + gap;
    submarines.forEach((image, index) => {
      // L'image déborde de sa boîte de 75 points de chaque côté, pour une boîte de 620.
      const width = box * image.width / 620, height = width * image.height / image.width;
      const middle = isAlone ? WIDTH / 2 : 80 + box / 2 + index * (box + 20);
      pen.drawImage(image, middle - width / 2, y + boxHeight / 2 - height / 2, width, height);
    });
    y += boxHeight + 24;
    centered(isAlone ? "Champion des profondeurs" : "Victoire partagée", y + 26, 44, 700, SUN);
    y += 52;
    const names = winners.map(id => FLEET[id][0]);
    centered(isAlone ? names[0] : names.slice(0, -1).join(", ") + " et " + names.at(-1), y + nameSize * 0.6, nameSize, 900, isAlone ? FLEET[winners[0]][1] : FOAM, { least: 40 });
    y += nameSize * 1.19;
    if (crew) { centered(crew, y + 25, 42, 600, FOAM, { least: 30 }); y += 50; }

    y += gap;
    for (const team of teams) {
      const [name, color, shape] = FLEET[team.id], middle = y + row / 2, right = WIDTH - SIDE - 28;
      pen.beginPath();
      pen.roundRect(SIDE, y, WIDTH - 2 * SIDE, row, 36);
      pen.fillStyle = "rgb(4 18 34 / .55)";
      pen.fill();
      if (winners.includes(team.id)) {
        pen.beginPath();
        pen.roundRect(SIDE + 2, y + 2, WIDTH - 2 * SIDE - 4, row - 4, 34);
        pen.strokeStyle = color;
        pen.lineWidth = 4;
        pen.stroke();
      }
      write(String(1 + teams.filter(other => other.depth > team.depth).length), SIDE + 46, middle, 44, 800, MIST, { align: "center" });
      pen.beginPath();
      pen.arc(SIDE + 116, middle, 32, 0, 2 * Math.PI);
      pen.fillStyle = color;
      pen.fill();
      pen.save();
      pen.translate(SIDE + 116 - 16.5, middle - 16.5);
      pen.scale(33 / 24, 33 / 24);
      pen.fillStyle = INK;
      pen.fill(new Path2D(shape));
      pen.restore();
      write(`${team.depth}\u00a0m`, right, middle, 48, 800, FOAM, { align: "right", room: 190, least: 30 });
      const title = team.title ? write(team.title, right - 190, middle, 32, 700, SUN, { align: "right", room: 330, least: 25 }) : 0;
      const left = SIDE + 168, room = right - 190 - title - 24 - left;
      write(name, left, team.crew ? middle - 16 : middle, 42, 800, color, { room, least: 30 });
      if (team.crew) write(team.crew, left, middle + 25, 29, 500, MIST, { room });
      y += row + 14;
    }

    y += gap - 14;
    centered("À ton tour de plonger", y + 23, 38, 700, FOAM);
    if (store) {
      // Le badge d'Apple, tel quel, avec autour un vide d'au moins un quart de sa hauteur.
      const width = 96 * store.width / store.height;
      font(46, 800);
      const start = (WIDTH - width - 36 - pen.measureText("unlog.net/immersion").width) / 2;
      pen.drawImage(store, start, y + 70, width, 96);
      write("unlog.net/immersion", start + width + 36, y + 118, 46, 800, SUN);
    } else {
      centered("unlog.net/immersion", y + 77, 46, 800, SUN);
    }
    return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("image vide")), "image/jpeg", 0.92));
  }

  addEventListener("hashchange", () => location.reload());
  try {
    const blob = await draw(read());
    const file = new File([blob], "podium-immersion.jpg", { type: "image/jpeg" });
    const source = URL.createObjectURL(blob);
    $("image").src = source;
    $("image").hidden = false;
    const canShare = !!navigator.canShare?.({ files: [file] });
    $("share").hidden = !canShare;
    $("save").hidden = canShare;
    $("save").href = source;
    $("message").textContent = canShare ? "Choisis Instagram, WhatsApp, ou enregistre l’image." : "Ton navigateur ne partage pas les images. Enregistre-la, puis partage-la depuis tes photos.";
    $("share").addEventListener("click", async () => {
      try {
        // Rien que l'image : avec un texte ou un lien en plus, certaines apps l'ignorent.
        await navigator.share({ files: [file] });
      } catch (error) {
        if (error.name === "AbortError") return;
        $("save").hidden = false;
        $("message").textContent = "Le partage n’a pas marché. Enregistre l’image, puis partage-la depuis tes photos.";
      }
    });
  } catch (error) {
    console.warn(error);
    $("message").textContent = "Ce lien ne contient pas de podium. Scanne à nouveau le QR code à la fin d’une partie.";
  }
})();
