/* Dankfolie: ein 34-Zoll-Ultrawide-Monitor aus weißem Ton, auf dem Provinter läuft (Videoschleife).
   Gekrümmtes 21:9-Panel (1800R), weiche runde Maske, liegt im Hintergrund der dunklen Folie.
   Eigener kleiner Renderer, rendert nur, solange die Dankfolie sichtbar ist.
   Wird die Seite direkt aus dem Dateisystem geöffnet, darf WebGL das Video nicht lesen: dann zeigt
   die Folie dasselbe Video flach in einem CSS-3D-Rahmen (siehe .monitor--flach). */
(function () {
	'use strict';

	const folie = document.querySelector('.folie--schluss');
	const huelle = folie && folie.querySelector('.monitor');
	if (!huelle || !window.THREE) return;

	const leinwand = huelle.querySelector('.monitor-leinwand');
	const video = huelle.querySelector('.monitor-video');
	const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)');
	const standbild = new URLSearchParams(location.search).has('standbild');
	const GROESSE = 1040;               // Bühnenpixel der quadratischen Fläche
	const STANDBILD_ZEIT = 27;          // Sekunde im Video für Standbilder (Lotse und KI-Frage)

	/* ---- Maße in Szeneneinheiten: Panel 21:9, Krümmung 1800R wie beim echten 34-Zoll-Gerät ---- */
	const B = 2.39, H = 1.0;            // sichtbare Bildfläche
	const R = 5.4;                      // Krümmungsradius (Bildbreite 80 cm bei 1800R ≈ 2,25 × Breite)
	const RAND = 0.045;                 // Gehäuserand um die Bildfläche

	/* ---- Renderer, Szene, Kamera ---- */
	let renderer;
	try {
		renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, alpha: true, powerPreference: 'high-performance' });
	} catch (e) {
		huelle.classList.add('monitor--flach');
		return;
	}
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.05;
	renderer.setClearColor(0x000000, 0);

	const szene = new THREE.Scene();
	const kamera = new THREE.PerspectiveCamera(27, 1, 0.1, 50);

	szene.add(new THREE.HemisphereLight(0xffffff, 0x203457, 0.75));
	const fuehrung = new THREE.DirectionalLight(0xffffff, 1.7);
	fuehrung.position.set(-3.5, 4.5, 5.5);
	szene.add(fuehrung);
	const kante = new THREE.DirectionalLight(0xa9c2ff, 1.0);  // kühles Kantenlicht trennt das Gerät vom dunklen Grund
	kante.position.set(4.5, 2.2, -3.5);
	szene.add(kante);
	const fuell = new THREE.DirectionalLight(0xffffff, 0.35);
	fuell.position.set(2, -1.5, 4);
	szene.add(fuell);

	const ton = new THREE.MeshPhysicalMaterial({
		color: 0xf3f4f7, roughness: 0.6, metalness: 0, sheen: 0.5, sheenRoughness: 0.55, sheenColor: 0xffffff, clearcoat: 0.12, clearcoatRoughness: 0.5
	});

	/* ---- Formen ---- */

	// Abgerundetes Rechteck mit fein unterteilten Geraden, damit es sich danach sauber biegen lässt.
	function rundform(b, h, r, teile) {
		const p = [];
		const ecke = (cx, cy, a0) => { for (let i = 0; i <= 8; i++) { const a = a0 + (i / 8) * Math.PI / 2; p.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); } };
		const gerade = (x0, y0, x1, y1, n) => { for (let i = 1; i < n; i++) p.push(new THREE.Vector2(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)); };
		const x = b / 2 - r, y = h / 2 - r;
		ecke(x, -y, -Math.PI / 2); gerade(b / 2, -y, b / 2, y, 4);
		ecke(x, y, 0); gerade(x, h / 2, -x, h / 2, teile);
		ecke(-x, y, Math.PI / 2); gerade(-b / 2, y, -b / 2, -y, 4);
		ecke(-x, -y, Math.PI); gerade(-x, -h / 2, x, -h / 2, teile);
		return new THREE.Shape(p);
	}

	// Flach gebaute Geometrie um die senkrechte Achse biegen: Mittelpunkt der Krümmung liegt vor dem Bild (beim Betrachter).
	function biegen(geo) {
		const pos = geo.attributes.position;
		for (let i = 0; i < pos.count; i++) {
			const x = pos.getX(i), z = pos.getZ(i);
			const a = x / R, r = R - z;
			pos.setXYZ(i, r * Math.sin(a), pos.getY(i), R - r * Math.cos(a));
		}
		pos.needsUpdate = true;
		geo.computeVertexNormals();
		return geo;
	}

	function platte(b, h, r, tiefe, fase, z, loch) {
		const form = rundform(b, h, r, 90);
		// Mit Loch wird die Platte zum Rahmen: Ihre Flächen bestehen dann nur aus schmalen Streifen, die sich sauber mitbiegen.
		if (loch) form.holes.push(rundform(loch[0], loch[1], loch[2], 90));
		const geo = new THREE.ExtrudeGeometry(form, {
			depth: tiefe, bevelEnabled: true, bevelThickness: fase, bevelSize: fase, bevelOffset: -fase, bevelSegments: 5, curveSegments: 10
		});
		geo.translate(0, 0, z);
		return geo;
	}

	const geraet = new THREE.Group();

	// Gehäuse: dünne Front, dahinter die flachere Wölbung für die Technik
	// Front als Rahmen um die Bildfläche; dahinter eine geschlossene Rückwand (nur von hinten sichtbar)
	const front = new THREE.Mesh(biegen(platte(B + 2 * RAND, H + 2 * RAND, 0.04, 0.035, 0.012, -0.047, [B + 0.02, H + 0.02, 0.006])), ton);
	const wand = new THREE.Mesh(biegen(new THREE.PlaneGeometry(B + 2 * RAND, H + 2 * RAND, 160, 8).translate(0, 0, -0.06)), ton);
	wand.material = ton.clone(); wand.material.side = THREE.BackSide;
	const ruecken = new THREE.Mesh(biegen(platte(B * 0.62, H * 0.62, 0.16, 0.06, 0.05, -0.24)), ton);
	geraet.add(front, wand, ruecken);

	// Dunkler Glasrand und Bildfläche
	const glas = new THREE.Mesh(biegen(new THREE.PlaneGeometry(B + 0.018, H + 0.018, 120, 1).translate(0, 0, 0.0005)),
		new THREE.MeshStandardMaterial({ color: 0x0a0f1a, roughness: 0.25, metalness: 0 }));
	const textur = new THREE.VideoTexture(video);
	textur.colorSpace = THREE.SRGBColorSpace;
	textur.minFilter = THREE.LinearFilter;
	textur.magFilter = THREE.LinearFilter;
	textur.generateMipmaps = false;
	const bildMaterial = new THREE.MeshBasicMaterial({ map: textur, toneMapped: false, color: 0xf2f2f2 });
	const bild = new THREE.Mesh(biegen(new THREE.PlaneGeometry(B, H, 160, 1).translate(0, 0, 0.0012)), bildMaterial);
	geraet.add(glas, bild);

	// Standfuß: Hals hinter der Wölbung, flacher ovaler Fuß
	const hals = new THREE.Mesh(platte(0.2, 0.78, 0.06, 0.05, 0.02, 0), ton);
	hals.position.set(0, -0.62, -0.32);
	hals.rotation.x = -0.08;
	const arm = new THREE.Mesh(platte(0.26, 0.2, 0.07, 0.12, 0.03, 0), ton);
	arm.position.set(0, -0.06, -0.33);
	const fuss = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.53, 0.035, 72), ton);
	fuss.scale.set(1, 1, 0.5);
	fuss.position.set(0, -1.02, -0.26);
	geraet.add(hals, arm, fuss);

	// Weicher Kontaktschatten unter dem Fuß
	const sc = document.createElement('canvas');
	sc.width = sc.height = 128;
	const sg = sc.getContext('2d');
	const verlauf = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
	verlauf.addColorStop(0, 'rgba(0, 6, 20, .55)');
	verlauf.addColorStop(1, 'rgba(0, 6, 20, 0)');
	sg.fillStyle = verlauf;
	sg.fillRect(0, 0, 128, 128);
	const schatten = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.75),
		new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
	schatten.rotation.x = -Math.PI / 2;
	schatten.position.set(0, -1.04, -0.24);
	geraet.add(schatten);

	// Leicht zum Text gedreht und von etwas oberhalb gesehen
	geraet.rotation.y = -0.36;
	geraet.position.set(0.05, 0.12, 0);
	szene.add(geraet);

	/* ---- Größe ---- */
	let skala = 1;
	function groesse() {
		const dpr = window.devicePixelRatio || 1;
		renderer.setPixelRatio(Math.min(2, dpr * skala));
		renderer.setSize(GROESSE, GROESSE, false);
		kamera.aspect = 1;
		kamera.updateProjectionMatrix();
	}
	document.addEventListener('buehne:skala', (e) => { skala = e.detail.skala; groesse(); zeichnen(performance.now()); });
	groesse();

	/* ---- Darf WebGL das Video lesen? (Dateisystem: nein) ---- */
	let flach = false;
	function pruefen() {
		try {
			const c = document.createElement('canvas');
			c.width = c.height = 2;
			const g = c.getContext('2d');
			g.drawImage(video, 0, 0, 2, 2);
			g.getImageData(0, 0, 1, 1);
		} catch (e) {
			flach = true;
			huelle.classList.add('monitor--flach');
		}
	}

	/* ---- Schleife ---- */
	let aktiv = false;
	let laufend = false;
	function zeichnen(t) {
		if (flach) return;
		const s = (ruhig.matches || standbild) ? 0 : 1;
		const z = t / 1000;
		kamera.position.set(0, 0.38, 6.3);
		kamera.lookAt(0, -0.08, 0);
		// Atmen: schwebt, kippt und dreht sich kaum merklich, jede Bewegung mit eigenem langsamen Takt
		const w = (periode, phase) => Math.sin(z * 2 * Math.PI / periode + phase) * s;
		geraet.position.y = 0.12 + w(7.2, 0) * 0.018;
		geraet.rotation.set(w(9.1, 1.3) * 0.012, -0.36 + w(11.7, 0.4) * 0.022, w(13.3, 2.1) * 0.006);
		renderer.render(szene, kamera);
	}
	function bildlauf(t) {
		if (!aktiv || document.hidden) { laufend = false; return; }
		zeichnen(t);
		requestAnimationFrame(bildlauf);
	}
	function starten() {
		if (laufend) return;
		laufend = true;
		requestAnimationFrame(bildlauf);
	}

	function ruhezustand() {
		// Standbild und reduzierte Bewegung: ein ruhiges Bild aus der Mitte der Tour, kein Abspielen
		video.pause();
		const setzen = () => { video.currentTime = STANDBILD_ZEIT; };
		if (video.readyState >= 1) setzen(); else video.addEventListener('loadedmetadata', setzen, { once: true });
		video.addEventListener('seeked', () => { textur.needsUpdate = true; zeichnen(performance.now()); }, { once: true });
	}

	video.addEventListener('loadeddata', () => { pruefen(); zeichnen(performance.now()); }, { once: true });

	document.addEventListener('folie:wechsel', (e) => {
		aktiv = e.detail.folie === folie;
		if (aktiv) {
			if (video.preload !== 'auto') video.preload = 'auto';
			if (standbild || ruhig.matches) ruhezustand();
			else { video.play().catch(() => {}); starten(); }
		} else {
			video.pause();
		}
	});
	document.addEventListener('visibilitychange', () => { if (!document.hidden && aktiv && !standbild && !ruhig.matches) { video.play().catch(() => {}); starten(); } });
})();
