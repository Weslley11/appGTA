import { expect, test, type Page } from "@playwright/test";

/** Fails the test on any console error or failed request for the site's own files. */
/** Waits until the map has loaded its icons, pins and handlers. */
const mapReady = (page: Page) => page.locator("#map[data-ready]").waitFor();

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith("http://localhost")) errors.push(`${r.status()} ${r.url()}`);
  });
  return errors;
}

test("loads the map, its tiles and the category list without errors", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./#mapa");
  await page.locator("#map[data-tiles]").waitFor();
  await expect(page.locator("#scroll .kind").first()).toBeAttached();
  expect(await page.locator("#scroll .kind").count()).toBeGreaterThan(30);
  expect(errors).toEqual([]);
});

test("search focuses a location, and marking it found updates the count", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./#mapa");
  await mapReady(page);
  // Phones start with the panel slid off screen (still "visible" to Playwright), so check the class.
  const openPanel = async () => {
    if ((await page.locator("body").getAttribute("class"))?.includes("closed"))
      await page.locator(".ctl-filters").click();
  };
  await openPanel();
  await page.locator("#q").fill("marquise");
  await page.locator("#results [role=option]").first().click();

  const popup = page.locator(".maplibregl-popup:not(.tip) .maplibregl-popup-content");
  await expect(popup.locator("h3")).toContainText("Marquise Bernard");
  await expect(page).toHaveURL(/view=/);

  const found = popup.locator(".found-btn");
  await expect(found).toHaveText("Marcar como encontrado");
  await found.click();
  await expect(found).toHaveText("Encontrado");
  await expect(found).toHaveAttribute("aria-pressed", "true");

  // On phones the panel closes when a result is picked; open it again to read the count.
  if ((await page.locator("body").getAttribute("class"))?.includes("closed"))
    await page.locator(".ctl-filters").click();
  await expect(page.locator(".kind", { hasText: "Cartas colecionáveis" }).locator(".count")).toHaveText(/^1 de /);
  // Search results say so too.
  await page.locator("#q").fill("marquise");
  await expect(page.locator("#results [role=option]").first()).toContainText(", encontrado");
  expect(errors).toEqual([]);
});

test("search finds real-world places, districts and categories, and works from the keyboard", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./#mapa");
  await mapReady(page);
  const openPanel = async () => {
    if ((await page.locator("body").getAttribute("class"))?.includes("closed"))
      await page.locator(".ctl-filters").click();
  };
  await openPanel();
  const q = page.locator("#q");

  await q.fill("ritz");
  await expect(page.locator("#results [role=option]", { hasText: "Vice Regal" })).toBeVisible();

  await q.fill("pacotes escondidso");
  await expect(page.locator(".result-note[role=status]")).toContainText("exatamente");
  await expect(page.locator("#results [role=group][aria-label=Categorias] [role=option]")).toContainText(
    "Pacotes escondidos",
  );

  await q.fill("xyzzy");
  await expect(page.locator(".result-note[role=status]")).toContainText("Nada encontrado");

  // Picking a district shows only the locations inside it, until the chip is cleared.
  await q.fill("key lento");
  await expect(page.locator("#results [role=group][aria-label=Distritos] [role=option]")).toContainText("Key Lento");
  await q.press("Enter");
  await expect(page).toHaveURL(/district=Key\+Lento/);
  await openPanel();
  const chip = page.locator(".chip-on", { hasText: "Só Key Lento" });
  await expect(chip).toHaveText(/^Só Key Lento, 0 de [1-9]\d* encontrados/);
  await chip.click();
  await expect(page).not.toHaveURL(/district=/);

  await q.fill("waink scans");
  await page.locator("#results [role=group][aria-label=Categorias] [role=option]").first().click();
  await expect(page).toHaveURL(/kinds=[a-z-]+(&|$)/);
  expect(errors).toEqual([]);
});

test("right-clicking the map offers a pre-filled missing-location report", async ({ page, isMobile }) => {
  test.skip(isMobile, "right-click is a desktop gesture; phones use long-press");
  await page.goto("./?view=3/505/480");
  await mapReady(page);
  await page.locator("#map").click({ button: "right", position: { x: 700, y: 400 } });
  const link = page.locator(".maplibregl-popup:not(.tip) .maplibregl-popup-content a.btn");
  await expect(link).toHaveText("Relatar local faltando");
  const url = new URL((await link.getAttribute("href"))!);
  expect(url.searchParams.get("template")).toBe("missing-location.yml");
  expect(url.searchParams.get("position")).toMatch(/^x [\d.]+, y [\d.]+$/);
});

test("embed mode starts with the panel closed and links to the full map", async ({ page }) => {
  await page.goto("./?embed=1");
  await expect(page.locator("body")).toHaveClass(/embed/);
  await expect(page.locator("body")).toHaveClass(/closed/);
  await expect(page.getByRole("link", { name: "Abrir mapa completo" })).toBeVisible();
});

test("publishes the asset index and the wiki export", async ({ request }) => {
  const assets = (await (await request.get("./assets.json")).json()) as { data: Record<string, string> };
  expect(assets.data.locations).toBe("data/locations.json");
  const wiki = (await (await request.get("./wiki/index.json")).json()) as {
    maps: unknown[];
    articles: { path: string }[];
  };
  expect(wiki.maps.length).toBeGreaterThanOrEqual(31);
  expect((await request.get(`./wiki/${wiki.articles[0].path}`)).ok()).toBe(true);
});

test("a location link opens its popup even though it is requested before the map has loaded", async ({ page }) => {
  await page.goto("./?id=hidden-package-001");
  await expect(page.locator(".maplibregl-popup:not(.tip) .maplibregl-popup-content h3")).toContainText(
    "Marquise Bernard",
  );
});

test("keyboard users can reach on-screen locations through the In view list", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard navigation");
  await page.goto("./?view=4/505/480");
  await mapReady(page);
  const summary = page.locator(".in-view summary");
  await expect(summary).toContainText(/Na tela \(\d+\)/);
  await summary.focus();
  await page.keyboard.press("Enter");
  const first = page.locator(".in-view li button").first();
  await expect(first).toBeVisible();
  const name = (await first.locator("span").innerText()).split("\n")[0];
  await first.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".maplibregl-popup:not(.tip) .maplibregl-popup-content h3")).toHaveText(name);
  // Focus moved into the popup, onto its first action.
  await expect(page.locator(".maplibregl-popup:not(.tip) .maplibregl-popup-content .pop-actions :focus")).toHaveCount(
    1,
  );
});

test("each location has a static page for search engines, listed in the sitemap", async ({ page, request }) => {
  const sitemap = await (await request.get("./sitemap.xml")).text();
  expect(sitemap).toContain("/l/hidden-package-001/</loc>");
  expect(await (await request.get("./robots.txt")).text()).toContain("Sitemap: ");

  await page.goto("./l/hidden-package-001/");
  await expect(page).toHaveTitle(/Marquise Bernard, Key Lento/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/l\/hidden-package-001\/$/);
  await page.getByRole("link", { name: "Open on the map" }).click();
  await expect(page.locator(".maplibregl-popup:not(.tip) .maplibregl-popup-content h3")).toContainText(
    "Marquise Bernard",
  );
});

test("progress moves to another device through a progress link", async ({ browser, isMobile, baseURL }) => {
  test.skip(isMobile, "one device pair is enough");
  const phone = await browser.newContext({ baseURL, permissions: ["clipboard-read", "clipboard-write"] });
  const a = await phone.newPage();
  await a.goto("./?id=hidden-package-001");
  await a.locator(".found-btn").click();
  await expect(a.locator(".found-btn")).toHaveText("Encontrado");
  await a.getByRole("button", { name: "Compartilhar progresso" }).click();
  const link = await a.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/\?progress=[a-z0-9]{6}\.[a-z0-9]+\.[A-Za-z0-9_-]+$/);

  const laptop = await browser.newContext({ baseURL });
  const b = await laptop.newPage();
  await b.goto(link);
  const dialog = b.getByRole("dialog", { name: "Carregar o progresso deste link?" });
  await expect(dialog).toContainText("Encontrados no link: 1. Neste aparelho: 0.");
  await dialog.getByRole("button", { name: "Substituir o meu" }).click();
  await expect(dialog).toBeHidden();
  await expect(b.locator(".kind", { hasText: "Cartas colecionáveis" }).locator(".count")).toHaveText(/^1 de /);
  await phone.close();
  await laptop.close();
});

test("a progress link from older map data says so instead of loading", async ({ page }) => {
  await page.goto("./?progress=zzzzzz.AAAA");
  await expect(page.getByRole("dialog")).toContainText("versão antiga dos dados do mapa");
});

test("after one visit the map opens with no connection", async ({ page, context }) => {
  await page.goto("./?view=3/505/480");
  await mapReady(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  // Reload once while online so the page, its built files and the tiles in view go through the worker.
  await page.reload();
  await mapReady(page);
  await page.locator("#map[data-tiles]").waitFor();

  await context.setOffline(true);
  await page.goto("./?view=3/505/480&district=Hamlet");
  await mapReady(page);
  await page.locator("#map[data-tiles]").waitFor();
  await context.setOffline(false);
});

test("a district link opens on that district, with its found count", async ({ page }) => {
  await page.goto("./?district=Hamlet");
  await mapReady(page);
  await expect(page).toHaveURL(/view=(\d+(\.\d+)?)/);
  const zoom = Number(/view=([\d.]+)/.exec(decodeURIComponent(page.url()))![1]);
  expect(zoom).toBeGreaterThanOrEqual(2); // the whole island fits at about 0.5
  if ((await page.locator("body").getAttribute("class"))?.includes("closed"))
    await page.locator(".ctl-filters").click();
  await expect(page.locator(".chip-on")).toHaveText(/^Só Hamlet, 0 de [1-9]\d* encontrados/);
});

test("a place that is also a synced location shows once, with both sets of details", async ({ page }) => {
  // L1488 (places.json) and clothing-001 (locations.json) are the same shop; the old ?id= still opens it.
  await page.goto("./?id=L1488");
  await mapReady(page);
  const popup = page.locator(".maplibregl-popup:not(.tip) .maplibregl-popup-content");
  await expect(popup).toContainText("Na vida real:");
  await expect(popup.locator(".pop-report", { hasText: "lugar real" })).toBeVisible();
  await expect(page.locator(".maplibregl-popup:not(.tip)")).toHaveCount(1);
});

test("pressing / jumps to the search box", async ({ page, isMobile }) => {
  test.skip(isMobile, "a keyboard shortcut");
  await page.goto("./#mapa");
  await mapReady(page);
  await page.locator("#map").click({ position: { x: 600, y: 400 } });
  await page.keyboard.press("/");
  await expect(page.locator("#q")).toBeFocused();
  await expect(page.locator("#q")).toHaveValue(""); // the "/" itself is not typed
});

test("a category group collapses from its heading, and Show all / Hide all sit outside the toggle", async ({
  page,
}) => {
  await page.goto("./#mapa");
  await mapReady(page);
  if ((await page.locator("body").getAttribute("class"))?.includes("closed"))
    await page.locator(".ctl-filters").click();
  const toggle = page.getByRole("button", { name: "Colecionáveis" });
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".kind", { hasText: "Pacotes escondidos" })).toBeVisible();
  // The chevron points down while open (a leftover <details> rule once rotated it).
  await expect(toggle.locator(".chev")).toHaveCSS("transform", "none");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".kind", { hasText: "Pacotes escondidos" })).toBeHidden();
  // Show all / Hide all still work while the group is collapsed, and don't toggle it.
  await page.locator(".group", { has: toggle }).getByRole("button", { name: "Ocultar todos" }).click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page).toHaveURL(/kinds=/);
});

test("a chip over the map shows only one category, and a second tap or Tudo brings the rest back", async ({ page }) => {
  await page.goto("./#mapa");
  await mapReady(page);
  const chips = page.getByRole("navigation", { name: "Ver só uma categoria" });
  await chips.getByRole("button", { name: "Cestas" }).click();
  await expect(page).toHaveURL(/kinds=hoop(&|$)/);
  await expect(chips.getByRole("button", { name: "Cestas" })).toHaveAttribute("aria-pressed", "true");
  await chips.getByRole("button", { name: "Segredos" }).click();
  await expect(page).toHaveURL(/kinds=easteregg(&|$)/);
  await chips.getByRole("button", { name: "Segredos" }).click();
  await expect(page).not.toHaveURL(/kinds=/);
  await expect(chips.getByRole("button", { name: "Tudo" })).toHaveAttribute("aria-pressed", "true");
});

test("Next nearby jumps to the closest unfound location of the same category", async ({ page }) => {
  await page.goto("./?id=meteorite-001");
  await mapReady(page);
  const popup = page.locator(".maplibregl-popup:not(.tip) .maplibregl-popup-content");
  await expect(popup.locator(".pop-kind")).toContainText(/meteorit/i);
  await expect(page).toHaveURL(/view=/);
  const before = new URL(page.url()).searchParams.get("view");
  await popup.getByRole("button", { name: "Próximo por perto" }).click();
  await expect(page.locator(".maplibregl-popup:not(.tip)")).toHaveCount(1); // the old one is gone, not just fading
  await expect(popup.locator(".pop-kind")).toContainText(/meteorit/i);
  // Most meteorites share a name, so check the map moved to another one.
  await expect.poll(() => new URL(page.url()).searchParams.get("view")).not.toBe(before);
});

test("an old ?view= link opens centred on the same spot", async ({ page }) => {
  // Map units to game coordinates: gx = x * 32 - 16384, gy = 16384 - y * 32 (README).
  for (const [view, gx, gy] of [
    ["3/505/480", -224, 1024],
    ["5/300/700", -6784, -6016],
  ] as const) {
    await page.goto(`./?view=${view}`);
    await mapReady(page);
    const box = (await page.locator("#map").boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const text = (await page.locator(".coords").textContent()) ?? "";
    const [x, y] = [...text.matchAll(/-?[\d,]+/g)].slice(0, 2).map((m) => Number(m[0].replace(/,/g, "")));
    expect(Math.abs(x - gx)).toBeLessThan(40);
    expect(Math.abs(y - gy)).toBeLessThan(40);
  }
});

test("opens on the Central hub, and the nav moves between the hub, the map and the trophies", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Central GTA VI" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Seções do guia" });
  await nav.getByRole("link", { name: "Platina" }).click();
  await expect(page).toHaveURL(/#platina$/);
  await expect(page.getByRole("heading", { name: "Rumo à Platina" })).toBeVisible();
  const first = page.locator(".trophy-card").first();
  await first.click();
  await expect(page.locator(".trophy-progress-top strong")).toHaveText("1 de 55 troféus");
  await nav.getByRole("link", { name: "Central" }).click();
  await expect(page.locator(".stat", { hasText: "Troféus" })).toContainText("1 de 55");
  await page.getByRole("button", { name: "Abrir o mapa" }).click();
  await expect(page).toHaveURL(/#mapa$/);
  await mapReady(page);
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Central GTA VI" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("the guide ticks steps, counts the 100% and leads a route over the map", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./#guia");
  await expect(page.getByRole("heading", { name: "Do zero à Platina" })).toBeVisible();
  await page.getByText("Escaneie com o WAiNK todo veículo").click();
  await expect(page.locator(".guide-card").first().locator(".tally")).toHaveText("1/5");
  const GREEN = "rgb(26, 127, 69)"; // --done: a finished item is a green box
  await expect(page.locator(".steps label.done")).toHaveCSS("background-color", GREEN);

  await page.getByRole("button", { name: "100%", exact: true }).click();
  await page.getByRole("spinbutton", { name: /^Bancos/ }).fill("22");
  await page.getByRole("spinbutton", { name: /^Bancos/ }).blur();
  await expect(page.locator(".trophy-progress-top")).toContainText("1 de 35");
  await expect(page.locator(".check.done")).toHaveCSS("background-color", GREEN);
  await expect(page.locator(".trophy-progress-top")).toContainText("2%");

  await page.getByRole("button", { name: "Rotas", exact: true }).click();
  await page.getByRole("button", { name: /^Payday Loans/ }).click();
  await page.getByRole("button", { name: "Começar no mapa" }).click();
  await expect(page).toHaveURL(/#mapa$/);
  await mapReady(page);
  const bar = page.locator(".route-bar");
  await expect(bar).toContainText("1 de 7");
  await bar.getByRole("button", { name: "Feito, próxima" }).click();
  await expect(bar).toContainText("2 de 7");
  await page.goBack();
  await expect(page.getByRole("button", { name: "Continuar no mapa" })).toBeVisible();
  await expect(page.locator(".stops .done")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("the guide shows where each place is on a picture of the map", async ({ page }) => {
  const errors = watchErrors(page);
  const tiles: string[] = [];
  page.on("request", (r) => {
    if (/\/tiles(-low)?\//.test(r.url())) tiles.push(r.url());
  });
  const drawn = (snap: ReturnType<typeof page.locator>) =>
    expect
      .poll(() => snap.locator("img").evaluateAll((l) => l.every((i) => (i as HTMLImageElement).naturalWidth > 0)))
      .toBe(true);
  await page.goto("./#guia");
  await page.getByRole("button", { name: "Segredos", exact: true }).click();
  expect(tiles).toEqual([]); // closed cards cost nothing
  await page.locator(".secret summary").filter({ hasText: "Oceanarium" }).first().click();
  const place = page.locator(".secret[open] .place-card");
  await expect(place).toBeVisible();
  await expect(place.locator(".snap-close")).toBeVisible();
  await drawn(place);
  await place.getByRole("button", { name: "Região" }).click();
  await expect(place.locator(".snap-close")).toHaveCount(0);
  await drawn(place);

  await page.getByRole("button", { name: "Rotas", exact: true }).click();
  await page.getByRole("button", { name: /^Payday Loans/ }).click();
  const leg = page.getByRole("img", { name: "Mapa das paradas 1 a 7" });
  await leg.scrollIntoViewIfNeeded();
  await drawn(leg);
  await expect(leg.locator(".snap-num")).toHaveCount(7);
  expect(errors).toEqual([]);
});

test("the hub opens without downloading the map, and a close view reads only its own tiles", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (r) => asked.push(new URL(r.url()).pathname));
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Central GTA VI" })).toBeVisible();
  expect(asked.filter((p) => /\/(tiles|tiles-low|basemap)\//.test(p))).toEqual([]);

  await page.goto("./?view=4.6/500/456");
  await page.locator("#map[data-tiles]").waitFor();
  // Close in, "Oficial" draws the aerial picture, and only the tiles on screen.
  const aerial = asked.filter((p) => p.includes("/aereo/"));
  expect(aerial.length).toBeGreaterThan(0);
  expect(aerial.length).toBeLessThan(40);
  expect(asked.filter((p) => p.endsWith(".pbf"))).toEqual([]);
  await expect(page.locator(".maplibregl-ctrl-attrib")).toContainText("CC BY 4.0");
});

test("the vehicles page shows photos, filters them, and leads to the map and back", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./#veiculos");
  const cards = page.locator(".vehicle-card");
  await expect(cards).toHaveCount(543);
  await expect
    .poll(() =>
      cards
        .first()
        .locator("img")
        .evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth),
    )
    .toBe(512);
  await page.getByRole("button", { name: /^Barcos/ }).click();
  await expect(cards).toHaveCount(45);
  await page.getByRole("button", { name: /^Todos/ }).click();
  await page.getByRole("searchbox", { name: "Pesquisar veículo" }).fill("punk putter");
  await expect(cards).toHaveCount(1);
  await cards.first().click();
  const sheet = page.locator(".vehicle-sheet");
  await expect(sheet.locator(".vehicle-meters li")).toHaveCount(5);
  await sheet.locator(".vehicle-places button").first().click();
  await mapReady(page);
  const popup = page.locator(".maplibregl-popup:not(.tip) .maplibregl-popup-content");
  await expect(popup.locator("h3")).toContainText("Punk Putter Caddy");
  await popup.getByRole("button", { name: "Ver ficha do veículo" }).click();
  await expect(page).toHaveURL(/#veiculos$/);
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Fechar" }).click();
  await expect(sheet).toBeHidden();
  expect(errors).toEqual([]);
});
