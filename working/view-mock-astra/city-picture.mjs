// node city-picture.mjs <browser helper> <game folder containing index.html>
// Take each city's picture from the plate for page/main/city-picture.js.
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [, , helper, folder] = process.argv;
if (!helper || !folder) throw new Error("Give the browser helper and the game's folder");
process.env.TREE = resolve(folder);
const { open } = await import(pathToFileURL(helper).href);
const { PARKS, placeOf } = await import(pathToFileURL(join(folder, "park/parks.mjs")).href);

// Choose before the first park loads. Only the served copy gives the desk access to the city.
function edit(html) {
	return html.replace("let picked = shelf.picked,", "let picked = new URL(location.href).searchParams.get('place'),")
		.replace("parkScene.onChange(change);", `window.cityDesk = { get city() { return city; }, PLATE_DEPTH, canvas, drawNow };
  parkScene.onChange(change);`);
}

// Runs in the page. Keep both passes in one turn so the game cannot move between them.
async function take(id) {
	const { scene, renderer, parkScene, parkCity, THREE } = window.lead;
	const { city, PLATE_DEPTH, canvas, drawNow } = window.cityDesk;
	if (parkScene.shown?.id !== id || !parkCity.reach || !city?.object.visible || city.object.parent !== scene)
		throw new Error(`The city for ${id} is not standing`);
	const skies = city.meshes().filter(mesh => mesh.material.name === "sky");
	if (skies.length !== 1) throw new Error(`Expected one city sky, found ${skies.length}`);
	const W = 4096, H = 1024, R = 230, TOP = 181, EYE = 1.6, N = 64, DEGREES = 216, FADE = 6;
	const arc = DEGREES * Math.PI / 180, near = .5, far = 3000, x = near * Math.tan(arc / (2 * N));
	const lens = new THREE.PerspectiveCamera(50, 1, near, far);
	lens.position.set(0, EYE, PLATE_DEPTH);
	lens.projectionMatrix.makePerspective(-x, x, near * (TOP - EYE) / R, -near * EYE / R, near, far, lens.coordinateSystem);
	lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
	const out = new OffscreenCanvas(W, H), brush = out.getContext("2d", { willReadFrequently: true });
	function pass(color) {
		scene.background = new THREE.Color(color);
		for (let i = 0; i < N; i++) {
			// Left field to right field. The inside of the cylinder reads in this same order.
			lens.rotation.y = (.5 - (i + .5) / N) * arc;
			renderer.render(scene, lens);
			brush.drawImage(canvas, i * W / N, 0, W / N, H);
		}
		if (renderer.getContext().isContextLost()) throw new Error("Lost the graphics memory during capture");
		return brush.getImageData(0, 0, W, H);
	}
	const { background, onBeforeRender } = scene, size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio();
	const keep = [...scene.children, ...city.meshes()].map(mesh => [mesh, mesh.visible]);
	let black, white;
	try {
		for (const child of scene.children) if (child !== city.object && !child.isLight) child.visible = false;
		// The normal hook would show the rest of the city for this lens.
		scene.onBeforeRender = () => {};
		city.showRest(false);
		skies[0].visible = false;
		renderer.setPixelRatio(1);
		renderer.setSize(2 * W / N, 2 * H, false);
		black = pass(0x000000);
		white = pass(0xffffff);
	} finally {
		for (const [mesh, visible] of keep) mesh.visible = visible;
		scene.background = background;
		scene.onBeforeRender = onBeforeRender;
		renderer.setSize(size.x, size.y, false);
		renderer.setPixelRatio(ratio);
		drawNow();
	}
	// A colored glow can saturate just one channel on white. Use the largest inferred opacity.
	const b = black.data, w = white.data, clamp = n => Math.max(0, Math.min(1, n));
	const opacity = i => 1 - (w[i] - b[i]) / 255;
	let highest = H;
	for (let y = 0, i = 0; y < H; y++) for (let col = 0; col < W; col++, i += 4) {
		const a = clamp(Math.max(opacity(i), opacity(i + 1), opacity(i + 2)));
		if (a >= .5 && y < highest) highest = y;
		const edge = Math.min(col, W - 1 - col) * DEGREES / W;
		b[i + 3] = 255 * a * clamp(edge / FADE);
		for (let j = i; j < i + 3; j++) b[j] = b[i + 3] ? 255 * clamp(b[j] / 255 / a) : 0;
	}
	if (highest === H) throw new Error("No buildings in the city picture");
	if (highest === 0) throw new Error("Buildings reach row 0. The top may be cut off");
	brush.putImageData(black, 0, 0);
	const blob = await out.convertToBlob({ type: "image/webp", quality: .86 });
	if (blob.type !== "image/webp") throw new Error("The browser cannot write WebP");
	const url = await new Promise((done, fail) => {
		const reader = new FileReader();
		reader.onload = () => done(reader.result);
		reader.onerror = () => fail(reader.error);
		reader.readAsDataURL(blob);
	});
	return { highest, data: url.split(",")[1] };
}

const browser = await open({ width: 411, height: 741, dpr: 2, edit });
try {
	for (const { id } of PARKS.filter(park => placeOf(park.id))) {
		await browser.go(`index.html?mode=live&cam=B&place=${encodeURIComponent(id)}`);
		await browser.until(asked => window.lead.parkScene.shown?.id === asked && window.lead.parkCity.reach && window.cityDesk?.city?.object.visible,
			`the city for ${id}`, 120, id);
		const { highest, data } = await browser.run(take, id);
		const file = `park/city-${id}.webp`, bytes = Buffer.from(data, "base64");
		writeFileSync(join(folder, file), bytes);
		console.log(`${file}: ${(bytes.length / 1024).toFixed(1)} KB, highest building row ${highest} (0 at top, at least half opaque)`);
	}
} finally {
	await browser.close();
}
