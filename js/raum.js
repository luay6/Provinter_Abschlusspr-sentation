/* Der Raum hinter den Folien, zwei Ebenen mit Three.js:

   1  Kulisse (#kulisse): vier helle, matte Kacheln ohne Details, weich unscharf am Rand. Sie bleiben an ihrem Platz und
      wandern von Folie zu Folie nur ein kleines Stück, wie bei einem langsamen Kameraschwenk. Gerendert mit halber
      Auflösung, die Unschärfe kommt aus CSS.
   2  Das P (#p-zeichen): das Provinter-Zeichen als weicher, matter Körper in Aurora mit runden Kanten (wie Ton oder
      Silikon) und einem weichen Schatten darunter. Es erscheint zur Wende und gleitet dann von Folie zu Folie (data-p).

   Beide Ebenen spiegeln eine kleine Studio-Umgebung (große, weiche Lichtflächen), daher die sanften Verläufe.
   Gerendert wird nur, solange sich etwas bewegt oder sichtbar schwebt. Reduzierte Bewegung: alles steht still. */
(function () {
	'use strict';

	const leinwandP = document.getElementById('p-zeichen');
	const leinwandKulisse = document.getElementById('kulisse');
	const buehne = document.getElementById('buehne');
	if (!window.THREE || !leinwandP || !leinwandKulisse) { document.body.classList.add('ohne-3d'); return; }

	const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)');
	const standbild = document.documentElement.classList.contains('standbild');
	const BREITE = 1920;
	const HOEHE = 1080;
	const ZWEI_PI = Math.PI * 2;

	function rendererFuer(canvas) {
		try {
			const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
			r.setClearColor(0x000000, 0);
			r.outputColorSpace = THREE.SRGBColorSpace;
			r.toneMapping = THREE.NoToneMapping;
			return r;
		} catch (fehler) {
			return null;
		}
	}

	const rendererP = rendererFuer(leinwandP);
	const rendererKulisse = rendererFuer(leinwandKulisse);
	if (!rendererP || !rendererKulisse) { document.body.classList.add('ohne-3d'); return; }
	document.body.classList.add('mit-3d');

	/* ---- Kamera: lange Brennweite wie bei Produktfotos ---- */

	const ABSTAND = 26;
	const BLICKWINKEL = 26;
	const PX = HOEHE / (2 * ABSTAND * Math.tan(THREE.MathUtils.degToRad(BLICKWINKEL / 2))); // Bühnenpixel je Einheit bei z = 0

	function kamera() {
		const k = new THREE.PerspectiveCamera(BLICKWINKEL, BREITE / HOEHE, 1, 200);
		k.position.set(0, 0, ABSTAND);
		return k;
	}
	const kameraP = kamera();
	const kameraKulisse = kamera();

	/* ---- Studio-Umgebung: heller Verlauf oben, gedämpftes Cosmic unten, drei weiche Lichtflächen ---- */

	// untenFarbe: dunkel für das P (Kontur), hell für die Kulisse (Kacheln bleiben weiß).
	function studio(renderer, untenFarbe) {
		const szene = new THREE.Scene();
		const kugel = new THREE.SphereGeometry(60, 48, 24);
		const oben = new THREE.Color(0xf2f4f9);
		const unten = new THREE.Color(untenFarbe);
		const farben = [];
		const pos = kugel.attributes.position;
		for (let i = 0; i < pos.count; i++) {
			const t = THREE.MathUtils.smoothstep(pos.getY(i) / 60, -0.55, 0.6);
			const c = unten.clone().lerp(oben, t);
			farben.push(c.r, c.g, c.b);
		}
		kugel.setAttribute('color', new THREE.Float32BufferAttribute(farben, 3));
		szene.add(new THREE.Mesh(kugel, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })));

		function lichtflaeche(b, h, x, y, z, staerke) {
			const m = new THREE.Mesh(
				new THREE.PlaneGeometry(b, h),
				new THREE.MeshBasicMaterial({ color: new THREE.Color(staerke, staerke, staerke * 0.97), side: THREE.DoubleSide })
			);
			m.position.set(x, y, z);
			m.lookAt(0, 0, 0);
			szene.add(m);
		}
		lichtflaeche(48, 30, 0, 32, 10, 1.6);    // sehr groß von oben
		lichtflaeche(30, 30, -24, 12, 26, 1.9);  // weiche Führung vorn links
		lichtflaeche(14, 30, 30, 4, 2, 1.0);     // leiser Saum rechts

		const pmrem = new THREE.PMREMGenerator(renderer);
		const textur = pmrem.fromScene(szene, 0.04).texture;
		pmrem.dispose();
		return textur;
	}

	/* ---- Formen ---- */

	// Pfad des Zeichens aus assets/brand/provinter-zeichen.svg (Gruppe „Mark“ im Logo).
	const PFAD = 'M65.86,100h-25.86c-5.52,0-10,4.48-10,10v25.86c0,8.91,10.77,13.37,17.07,7.07l25.86-25.86' +
		'C79.23,110.77,74.77,100,65.86,100Z' +
		'M110,30H40c-5.52,0-10,4.48-10,10v40c0,5.52,4.48,10,10,10h70c5.52,0,10-4.48,10-10v-40' +
		'C120,34.48,115.52,30,110,30Z';

	// Kleiner Leser für die Befehle des Pfads (M L H V C Z, groß und klein). SVG-y zeigt nach unten.
	function formenAusPfad(d) {
		const teile = d.match(/[MmLlHhVvCcZz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g);
		const formen = [];
		let form = null;
		let x = 0;
		let y = 0;
		let befehl = '';
		let i = 0;
		const zahl = () => parseFloat(teile[i++]);
		while (i < teile.length) {
			if (/[A-Za-z]/.test(teile[i])) befehl = teile[i++];
			const rel = befehl === befehl.toLowerCase();
			const bx = rel ? x : 0;
			const by = rel ? y : 0;
			switch (befehl.toUpperCase()) {
				case 'M':
					x = bx + zahl(); y = by + zahl();
					form = new THREE.Shape();
					formen.push(form);
					form.moveTo(x, -y);
					befehl = rel ? 'l' : 'L';
					break;
				case 'L': x = bx + zahl(); y = by + zahl(); form.lineTo(x, -y); break;
				case 'H': x = bx + zahl(); form.lineTo(x, -y); break;
				case 'V': y = by + zahl(); form.lineTo(x, -y); break;
				case 'C': {
					const a = [bx + zahl(), by + zahl(), bx + zahl(), by + zahl()];
					x = bx + zahl(); y = by + zahl();
					form.bezierCurveTo(a[0], -a[1], a[2], -a[3], x, -y);
					break;
				}
				case 'Z': form.closePath(); break;
				default: i++;
			}
		}
		return formen;
	}

	// Zentriert und auf Höhe 1 normiert.
	function normieren(geo) {
		geo.computeBoundingBox();
		const bb = geo.boundingBox;
		const h = bb.max.y - bb.min.y;
		geo.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2);
		geo.scale(1 / h, 1 / h, 1 / h);
		geo.computeVertexNormals();
		return geo;
	}

	// ExtrudeGeometry liefert flache Dreiecksnormalen: Die Fasen wirken dann facettiert. Gleiche Punkte bekommen hier eine
	// gemeinsame, nach Fläche gewichtete Normale. Weil die Fasen tangential in Deckel und Seiten übergehen, wird der
	// ganze Körper weich wie ein Kissen.
	function glatteNormalen(geo) {
		const pos = geo.attributes.position;
		const summen = new Map();
		const schluessel = (i) => Math.round(pos.getX(i) * 1e4) + ',' + Math.round(pos.getY(i) * 1e4) + ',' + Math.round(pos.getZ(i) * 1e4);
		const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
		const n = new THREE.Vector3();
		const ab = new THREE.Vector3(), cb = new THREE.Vector3();
		for (let i = 0; i < pos.count; i += 3) {
			a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
			cb.subVectors(c, b); ab.subVectors(a, b); n.crossVectors(cb, ab);
			for (let j = 0; j < 3; j++) {
				const k = schluessel(i + j);
				const s = summen.get(k);
				if (s) { s[0] += n.x; s[1] += n.y; s[2] += n.z; } else summen.set(k, [n.x, n.y, n.z]);
			}
		}
		const normalen = new Float32Array(pos.count * 3);
		for (let i = 0; i < pos.count; i++) {
			const s = summen.get(schluessel(i));
			const l = Math.hypot(s[0], s[1], s[2]) || 1;
			normalen[i * 3] = s[0] / l; normalen[i * 3 + 1] = s[1] / l; normalen[i * 3 + 2] = s[2] / l;
		}
		geo.setAttribute('normal', new THREE.BufferAttribute(normalen, 3));
		return geo;
	}

	// Weicher Schatten als Verlaufsscheibe (kein Schattenwurf nötig).
	function schattenTextur(farbe) {
		const c = document.createElement('canvas');
		c.width = c.height = 256;
		const g = c.getContext('2d');
		const v = g.createRadialGradient(128, 128, 0, 128, 128, 128);
		v.addColorStop(0, 'rgba(' + farbe + ', .55)');
		v.addColorStop(0.45, 'rgba(' + farbe + ', .22)');
		v.addColorStop(1, 'rgba(' + farbe + ', 0)');
		g.fillStyle = v;
		g.fillRect(0, 0, 256, 256);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}

	function rundRechteck(b, h, r) {
		const f = new THREE.Shape();
		f.moveTo(-b / 2 + r, -h / 2);
		f.lineTo(b / 2 - r, -h / 2);
		f.quadraticCurveTo(b / 2, -h / 2, b / 2, -h / 2 + r);
		f.lineTo(b / 2, h / 2 - r);
		f.quadraticCurveTo(b / 2, h / 2, b / 2 - r, h / 2);
		f.lineTo(-b / 2 + r, h / 2);
		f.quadraticCurveTo(-b / 2, h / 2, -b / 2, h / 2 - r);
		f.lineTo(-b / 2, -h / 2 + r);
		f.quadraticCurveTo(-b / 2, -h / 2, -b / 2 + r, -h / 2);
		return f;
	}

	/* ---- Ebene 1: Kulisse ---- */

	const szeneKulisse = new THREE.Scene();
	szeneKulisse.environment = studio(rendererKulisse, 0xd9dde8);
	szeneKulisse.add(new THREE.HemisphereLight(0xffffff, 0xd3d8e4, 0.55));
	// Hauptlicht oben links mit weichem Schatten: Er macht die kleinen erhabenen Details lesbar (wie Ton im Studio).
	rendererKulisse.shadowMap.enabled = true;
	rendererKulisse.shadowMap.type = THREE.PCFSoftShadowMap;
	{
		const licht = new THREE.DirectionalLight(0xffffff, 1.15);
		licht.position.set(-7, 9, 12);
		licht.castShadow = true;
		licht.shadow.mapSize.set(2048, 2048);
		licht.shadow.radius = 6;
		licht.shadow.bias = -0.0004;
		licht.shadow.normalBias = 0.02;
		const sk = licht.shadow.camera;
		sk.left = -15; sk.right = 15; sk.top = 10; sk.bottom = -10; sk.near = 1; sk.far = 60;
		szeneKulisse.add(licht);
	}
	const materialKachel = new THREE.MeshPhysicalMaterial({
		color: 0xf8f9fb, roughness: 0.72, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: 0xffffff, envMapIntensity: 0.75
	});
	// Rand (Fase und Seiten) im selben Weiß wie die Fläche: Abstand zum Grund schafft der weiche Schatten der Kulisse (CSS).
	const materialKachelRand = new THREE.MeshPhysicalMaterial({
		color: 0xf8f9fb, roughness: 0.7, metalness: 0, sheen: 0.3, sheenRoughness: 0.6, sheenColor: 0xffffff, envMapIntensity: 0.6
	});

	// Vier Kacheln in Widget-Formaten, fest am Rand (x, y vom Mittelpunkt, y nach unten), leicht gedreht.
	// art: welche erhabenen Details die Kachel trägt (Fehlerliste, Trend, Notizzettel, Kalender).
	const KACHELN = [
		{ b: 560, h: 360, x: -930, y: -420, z: -5, rx: 0.16, ry: 0.22, rz: -0.12, art: 'liste' },
		{ b: 420, h: 300, x: 960, y: -360, z: -7, rx: 0.2, ry: -0.26, rz: 0.1, art: 'diagramm' },
		{ b: 480, h: 280, x: -900, y: 470, z: -8, rx: -0.18, ry: 0.2, rz: 0.08, art: 'notiz' },
		{ b: 520, h: 340, x: 930, y: 450, z: -4, rx: -0.14, ry: -0.2, rz: -0.1, art: 'kalender' }
	];
	const SCHWENK_X = 26;  // Bühnenpixel, um die die Kulisse je Folie weiterwandert
	const SCHWENK_Y = 6;
	const TIEFE = 30;
	const VORNE = TIEFE / 2 + 14;  // Vorderseite der Kachel (Tiefe plus Fase), in Bühnenpixeln

	function zufall(saat) { const x = Math.sin(saat * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

	// Materialien der Widget-Details: Grundton weiß, dazu wenige Töne wie in der App (Tinte, Grau, Smart Tag, Auswahl).
	function ton(farbe, rauheit) {
		return new THREE.MeshPhysicalMaterial({ color: farbe, roughness: rauheit, metalness: 0, sheen: 0.2, sheenRoughness: 0.7, sheenColor: 0xffffff, envMapIntensity: 0.6 });
	}
	const TON = {
		flaeche: ton(0xf3f5f8, 0.85),  // vertiefte Flächen: Tabellenkopf, Schreibfeld
		text: ton(0xe6e9ee, 0.8),      // Fließtext als feine Linien
		tinte: ton(0xc0c7d3, 0.75),     // Überschriften, Werte, Auswahl (Cosmic, gedämpft)
		tag: ton(0xebeff5, 0.8),      // Smart Tag
		auswahl: ton(0xf7f6e2, 0.85)    // markierte Zeile (Aurora, sehr hell)
	};

	// Smart-Tag-Form wie in Provinter: links gerundet, rechts eine Spitze.
	function schildForm(b, h) {
		const r = 6, s = h * 0.45, f = new THREE.Shape();
		f.moveTo(-b / 2 + r, -h / 2);
		f.lineTo(b / 2 - s, -h / 2);
		f.lineTo(b / 2 - 2, -2);
		f.quadraticCurveTo(b / 2, 0, b / 2 - 2, 2);
		f.lineTo(b / 2 - s, h / 2);
		f.lineTo(-b / 2 + r, h / 2);
		f.quadraticCurveTo(-b / 2, h / 2, -b / 2, h / 2 - r);
		f.lineTo(-b / 2, -h / 2 + r);
		f.quadraticCurveTo(-b / 2, -h / 2, -b / 2 + r, -h / 2);
		return f;
	}

	// Flaches Relief mit scharfer, kleiner Fase: liest sich wie gedruckte UI, nicht wie eine Tablette.
	// Maße in Bühnenpixeln, Mitte x, y (y nach unten). opt: r Eckradius, z Sockel, mat Material, form eigene Kontur.
	function knubbel(gruppe, b, h, x, y, hoehe, opt) {
		opt = opt || {};
		const r = opt.r !== undefined ? opt.r : 4;
		const fase = Math.min(hoehe * 0.45, 1.4, Math.min(b, h) * 0.2);
		const geo = new THREE.ExtrudeGeometry(opt.form || rundRechteck(b, h, Math.min(r, b / 2, h / 2)), {
			depth: Math.max(0.3, hoehe - fase), curveSegments: 12, bevelEnabled: true, bevelThickness: fase, bevelSize: fase, bevelOffset: -fase, bevelSegments: 3
		});
		geo.scale(1 / PX, 1 / PX, 1 / PX);
		const m = new THREE.Mesh(geo, opt.mat || materialKachel);
		m.position.set(x / PX, -y / PX, (VORNE - 1 + (opt.z || 0)) / PX);
		m.castShadow = true;
		m.receiveShadow = true;
		gruppe.add(m);
	}
	const linie = (g, b, x, y, mat, z) => knubbel(g, b, 7, x, y, 1.2, { r: 3, mat: mat || TON.text, z });

	// Kopf jedes Widgets wie in Provinter: Symbol, Titel, drei runde Aktionen, feine Trennlinie.
	function widgetKopf(g, k, titel) {
		const l = -k.b / 2, o = -k.h / 2, y = o + 46;
		knubbel(g, 30, 30, l + 50, y, 2.5, { r: 9, mat: TON.flaeche });
		knubbel(g, 12, 12, l + 50, y, 1.2, { r: 3, mat: TON.tinte, z: 2.5 });
		knubbel(g, titel, 11, l + 78 + titel / 2, y, 1.4, { r: 3, mat: TON.tinte });
		for (let n = 0; n < 3; n++) {
			knubbel(g, 26, 26, l + k.b - 48 - n * 36, y, 2.5, { r: 13 });
			knubbel(g, 8, 8, l + k.b - 48 - n * 36, y, 1, { r: 4, mat: TON.text, z: 2.5 });
		}
		knubbel(g, k.b - 64, 2, 0, o + 80, 0.8, { r: 1, mat: TON.flaeche });
	}

	// Die Details bilden Widgets aus Provinter nach (nur was es gibt): Fehlerliste, Trend, Notizzettel, Kalender.
	function details(g, k) {
		const l = -k.b / 2, o = -k.h / 2, rechts = k.b / 2;
		if (k.art === 'liste') {
			widgetKopf(g, k, 120);
			// Tabellenkopf als vertiefte Leiste
			knubbel(g, k.b - 64, 30, 0, o + 110, 1.5, { r: 9, mat: TON.flaeche });
			[[l + 66, 46], [l + 160, 60], [l + 342, 34], [rechts - 150, 52]].forEach(([x, b]) => linie(g, b, x + b / 2, o + 110, TON.text, 1.5));
			for (let z = 0; z < 4; z++) {
				const y = o + 158 + z * 48;
				if (z === 0) knubbel(g, k.b - 64, 40, 0, y, 1.2, { r: 10, mat: TON.auswahl });
				const zb = z === 0 ? 1.2 : 0;
				linie(g, 70, l + 66 + 35, y, TON.tinte, zb);
				linie(g, 150 - (z % 2) * 46, l + 160 + (150 - (z % 2) * 46) / 2, y, TON.text, zb);
				knubbel(g, 20, 20, l + 352, y, 2, { r: 10, mat: TON.tinte, z: zb });
				if (z !== 2) {
					knubbel(g, 108, 26, rechts - 150 + 54, y, 2.5, { form: schildForm(108, 26), mat: TON.tag, z: zb });
					linie(g, 62, rechts - 150 + 14 + 31, y, TON.tinte, zb + 2.5);
				}
				if (z > 0 && z < 3) knubbel(g, k.b - 80, 1.5, 0, y + 24, 0.6, { r: 0.7, mat: TON.flaeche });
			}
		} else if (k.art === 'diagramm') {
			widgetKopf(g, k, 76);
			const unten = o + 232;
			for (let n = 0; n < 4; n++) knubbel(g, k.b - 96, 1.5, 12, unten - n * 40, 0.6, { r: 0.7, mat: TON.flaeche });
			for (let n = 0; n < 4; n++) linie(g, 16, l + 44, unten - n * 40, TON.text);
			[[0.5, 0.34], [0.72, 0.5], [0.58, 0.62], [0.9, 0.56], [0.66, 0.46], [0.8, 0.7]].forEach(([a, b], n) => {
				const x = l + 92 + n * 50;
				knubbel(g, 14, 120 * a, x, unten - 60 * a, 3.5, { r: 3, mat: TON.tinte });
				knubbel(g, 14, 120 * b, x + 17, unten - 60 * b, 2.5, { r: 3, mat: TON.auswahl });
			});
			knubbel(g, 12, 12, l + 92, o + 266, 1.5, { r: 3, mat: TON.tinte });
			linie(g, 60, l + 108 + 30, o + 266);
			knubbel(g, 12, 12, l + 200, o + 266, 1.5, { r: 3, mat: TON.auswahl });
			linie(g, 50, l + 216 + 25, o + 266);
		} else if (k.art === 'notiz') {
			widgetKopf(g, k, 100);
			const fb = k.b - 64, fy = o + 166;
			knubbel(g, fb, 128, 0, fy, 1.5, { r: 14, mat: TON.flaeche });
			[0.82, 0.6, 0.38].forEach((t, n) => linie(g, (fb - 48) * t, l + 56 + (fb - 48) * t / 2, fy - 38 + n * 26, TON.tinte, 1.5));
			knubbel(g, 2.5, 20, l + 56 + (fb - 48) * 0.38 + 8, fy + 14, 1.5, { r: 1, mat: TON.tinte, z: 1.5 });
			linie(g, 90, rechts - 32 - 45, o + k.h - 34);
		} else if (k.art === 'kalender') {
			widgetKopf(g, k, 104);
			const sx = (s) => l + 70 + s * 63, ry = (r) => o + 152 + r * 44;
			for (let s = 0; s < 7; s++) linie(g, 20, sx(s), o + 108, s > 4 ? TON.text : TON.tinte);
			// Zeitraum: helles Band, Anfang und Ende dunkel wie die Auswahl in der App
			knubbel(g, sx(6) - sx(2) + 40, 34, (sx(2) + sx(6)) / 2, ry(1), 1.2, { r: 10, mat: TON.tag });
			knubbel(g, sx(3) - sx(0) + 40, 34, (sx(0) + sx(3)) / 2, ry(2), 1.2, { r: 10, mat: TON.tag });
			for (let r = 0; r < 4; r++) {
				for (let s = 0; s < 7; s++) {
					const imBand = (r === 1 && s >= 2) || (r === 2 && s <= 3);
					const ende = (r === 1 && s === 2) || (r === 2 && s === 3);
					const z = imBand ? 1.2 : 0;
					if (ende) knubbel(g, 36, 30, sx(s), ry(r), 2.5, { r: 9, mat: TON.tinte, z });
					else if (!imBand) knubbel(g, 36, 30, sx(s), ry(r), 1.5, { r: 9 });
					knubbel(g, 12, 5, sx(s), ry(r), 1, { r: 2, mat: ende ? materialKachel : TON.text, z: z + (ende ? 2.5 : imBand ? 0 : 1.5) });
				}
			}
		}
	}

	const kacheln = KACHELN.map((k, i) => {
		const geo = new THREE.ExtrudeGeometry(rundRechteck(k.b, k.h, 44), {
			depth: TIEFE, curveSegments: 20, bevelEnabled: true, bevelThickness: 14, bevelSize: 14, bevelOffset: -14, bevelSegments: 8
		});
		geo.translate(0, 0, -TIEFE / 2);
		geo.scale(1 / PX, 1 / PX, 1 / PX);
		glatteNormalen(geo);
		const mesh = new THREE.Group();
		const koerper = new THREE.Mesh(geo, [materialKachel, materialKachelRand]);
		koerper.castShadow = true;
		koerper.receiveShadow = true;
		mesh.add(koerper);
		details(mesh, k);
		szeneKulisse.add(mesh);
		return { mesh, phase: zufall(i + 0.5) * ZWEI_PI, aktuell: null, von: null, nach: null, start: 0 };
	});

	// Auf der Titelfolie stehen die Kacheln größer und näher am Bild, wie Objekte auf einem Produktfoto.
	function kulissenLage(folienIndex, i) {
		const k = KACHELN[i];
		const schritt = folienIndex - 6;
		if (folienIndex === 0) {
			// zwei Kacheln, groß und vom Bildrand angeschnitten: Fehlerliste unten links, Trend oben rechts; Notizzettel und Kalender außerhalb des Bildes
			const titel = [{ x: -930, y: 440 }, { x: 870, y: -170 }, { x: -1700, y: 900 }, { x: 1750, y: 950 }][i];
			return { x: titel.x, y: titel.y, z: k.z + 3, rx: k.rx * 1.1, ry: k.ry * 1.2, rz: k.rz * 0.7, s: 1.35 };
		}
		return { x: k.x - schritt * SCHWENK_X * (1 + k.z / 20), y: k.y + Math.sin(folienIndex * 0.9 + i) * SCHWENK_Y, z: k.z, rx: k.rx, ry: k.ry, rz: k.rz, s: 1 };
	}

	const KULISSE_DECKKRAFT = { voll: 1, leise: 0.28, aus: 0 };
	let kulisseDeckkraft = { aktuell: 0, von: 0, nach: 1, start: 0 };

	/* ---- Ebene 2: das P ---- */

	const szeneP = new THREE.Scene();
	// Umgebung: siehe folienStudio weiter unten
	szeneP.add(new THREE.HemisphereLight(0xfffdf2, 0x8e96ad, 0.5));
	{
		const licht = new THREE.DirectionalLight(0xfffaf0, 0.55);
		licht.position.set(-6, 9, 11);
		szeneP.add(licht);
	}
	/* Das P als aufgeblasener Folienballon: Vorder- und Rückseite als Höhenfeld über dem echten Umriss
	   (kissenförmig, zur Naht hin mit Falten), dazu eine gekräuselte Schweißnaht rundum. Höhe 1, zentriert. */
	function ballonP(formen) {
		let polys = formen.map((f) => f.getPoints(90));
		const alle = polys.flat();
		const minX = Math.min(...alle.map((p) => p.x)), maxX = Math.max(...alle.map((p) => p.x));
		const minY = Math.min(...alle.map((p) => p.y)), maxY = Math.max(...alle.map((p) => p.y));
		const hoehe = maxY - minY, mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
		polys = polys.map((pl) => pl.map((p) => new THREE.Vector2((p.x - mx) / hoehe, (p.y - my) / hoehe)));
		const breite = (maxX - minX) / hoehe;
		// Bogenlänge je Umrisspunkt (für die Falten entlang der Naht)
		const laengen = polys.map((pl) => { const l = [0]; for (let i = 1; i < pl.length; i++) l.push(l[i - 1] + pl[i].distanceTo(pl[i - 1])); return l; });

		function innen(x, y) {
			let drin = false;
			for (const pl of polys) {
				for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) {
					const a = pl[i], b = pl[j];
					if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) drin = !drin;
				}
			}
			return drin;
		}
		function abstand(x, y) {
			let best = Infinity, bogen = 0;
			polys.forEach((pl, k) => {
				for (let i = 0; i < pl.length - 1; i++) {
					const a = pl[i], b = pl[i + 1];
					const dx = b.x - a.x, dy = b.y - a.y, ll = dx * dx + dy * dy || 1e-9;
					const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / ll));
					const qx = a.x + u * dx - x, qy = a.y + u * dy - y, d = qx * qx + qy * qy;
					if (d < best) { best = d; bogen = laengen[k][i] + u * Math.sqrt(ll) + k * 10; }
				}
			});
			return [Math.sqrt(best), bogen];
		}

		const R = 0.0045, HOCH = 0.12;
		const nx = Math.ceil((breite + 0.04) / R), ny = Math.ceil(1.04 / R);
		const x0 = -breite / 2 - 0.02, y0 = -0.52;
		const pos = [], idx = [], drin = new Int8Array((nx + 1) * (ny + 1)), hoehen = new Float32Array((nx + 1) * (ny + 1)), falte = new Float32Array((nx + 1) * (ny + 1));
		for (let j = 0; j <= ny; j++) {
			for (let i = 0; i <= nx; i++) {
				const x = x0 + i * R, y = y0 + j * R, k = j * (nx + 1) + i;
				if (!innen(x, y)) continue;
				drin[k] = 1;
				const [d, bogen] = abstand(x, y);
				// Falten nur in einem schmalen Streifen an der Naht (nach dem Druckausgleich aufgeprägt)
				const t = Math.min(1, d / 0.05);
				falte[k] = 1 - 0.06 * Math.pow(1 - t, 3) * (0.5 + 0.5 * Math.cos(bogen * 2 * Math.PI / 0.055));
			}
		}
		// Wie ein echter Ballon: Die Hülle ist eine Membran, die der Innendruck nach außen drückt (Δu = −1, u = 0 an der Naht).
		// Gelöst mit Überrelaxation: ergibt eine glatte Kuppel ohne Kanten, Ecken runden sich von selbst.
		{
			const w = nx + 1, n = hoehen.length, omega = 1.92;
			const nachbar = (k) => (drin[k] ? hoehen[k] : 0);
			for (let it = 0; it < 900; it++) {
				for (let k = 0; k < n; k++) {
					if (!drin[k]) continue;
					const neu = (nachbar(k - 1) + nachbar(k + 1) + nachbar(k - w) + nachbar(k + w) + R * R) / 4;
					hoehen[k] += omega * (neu - hoehen[k]);
				}
			}
			let max = 0;
			for (let k = 0; k < n; k++) if (hoehen[k] > max) max = hoehen[k];
			// Wurzelprofil: steiler an der Naht, voller in der Fläche, wie eine pralle Folie
			for (let k = 0; k < n; k++) if (drin[k]) hoehen[k] = HOCH * Math.pow(hoehen[k] / max, 0.5) * falte[k] + 0.003;
		}
		// Vorder- und Rückseite aus denselben Rasterpunkten
		const nummer = new Int32Array((nx + 1) * (ny + 1)).fill(-1);
		for (let k = 0; k < drin.length; k++) if (drin[k]) { nummer[k] = pos.length / 3; const i = k % (nx + 1), j = (k / (nx + 1)) | 0; pos.push(x0 + i * R, y0 + j * R, hoehen[k]); }
		const vorn = pos.length / 3;
		for (let k = 0; k < drin.length; k++) if (drin[k]) { const i = k % (nx + 1), j = (k / (nx + 1)) | 0; pos.push(x0 + i * R, y0 + j * R, -hoehen[k]); }
		for (let j = 0; j < ny; j++) {
			for (let i = 0; i < nx; i++) {
				const a = nummer[j * (nx + 1) + i], b = nummer[j * (nx + 1) + i + 1], c = nummer[(j + 1) * (nx + 1) + i], d = nummer[(j + 1) * (nx + 1) + i + 1];
				if (a >= 0 && b >= 0 && d >= 0) { idx.push(a, b, d); idx.push(vorn + a, vorn + d, vorn + b); }
				if (a >= 0 && d >= 0 && c >= 0) { idx.push(a, d, c); idx.push(vorn + a, vorn + c, vorn + d); }
			}
		}
		const huelle = new THREE.BufferGeometry();
		huelle.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		huelle.setIndex(idx);
		huelle.computeVertexNormals();

		// Gekräuselte Schweißnaht entlang des Umrisses
		const naehte = polys.map((pl) => {
			const kurve = new THREE.CatmullRomCurve3(pl.slice(0, -1).map((p) => new THREE.Vector3(p.x, p.y, 0)), true, 'centripetal');
			const segmente = Math.round(kurve.getLength() / 0.0025), rund = 10, r = 0.0125;
			const geo = new THREE.TubeGeometry(kurve, segmente, r, rund, true);
			const p = geo.attributes.position, mitte = new THREE.Vector3(), v = new THREE.Vector3();
			for (let s = 0; s <= segmente; s++) {
				const u = s / segmente;
				kurve.getPointAt(u % 1, mitte);
				const faktor = 1 + 0.14 * Math.cos(u * segmente * 2 * Math.PI / 7);
				for (let q = 0; q <= rund; q++) {
					const n = s * (rund + 1) + q;
					v.fromBufferAttribute(p, n).sub(mitte).multiplyScalar(faktor).add(mitte);
					p.setXYZ(n, v.x, v.y, v.z);
				}
			}
			geo.computeVertexNormals();
			return geo;
		});
		return { huelle, naehte };
	}

	// Studio mit Lichtstreifen: Folie lebt von den Spiegelungen.
	function folienStudio(renderer) {
		const szene = new THREE.Scene();
		szene.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ color: 0x8e96aa, side: THREE.BackSide })));
		const streifen = (b, h, x, y, z, st) => {
			const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(st, st, st), side: THREE.DoubleSide }));
			m.position.set(x, y, z); m.lookAt(0, 0, 0); szene.add(m);
		};
		streifen(60, 16, 0, 40, 6, 3.2);      // große Fläche oben
		streifen(6, 50, -30, 6, 22, 4.5);     // schmaler Streifen vorn links
		streifen(4, 46, 32, 4, 18, 3.4);      // Streifen rechts
		streifen(40, 5, 0, -14, 34, 1.6);     // Bodenreflex vorn
		streifen(8, 30, 6, 10, -40, 2.2);     // Gegenlicht hinten
		const pmrem = new THREE.PMREMGenerator(renderer);
		const t = pmrem.fromScene(szene, 0.02).texture;
		pmrem.dispose();
		return t;
	}
	szeneP.environment = folienStudio(rendererP);

	const ballon = ballonP(formenAusPfad(PFAD));
	const materialP = new THREE.MeshPhysicalMaterial({
		color: 0xe6e33c, metalness: 0.74, roughness: 0.17, envMapIntensity: 1.45,
		iridescence: 0.45, iridescenceIOR: 1.35, iridescenceThicknessRange: [180, 520],
		clearcoat: 0.6, clearcoatRoughness: 0.12
	});
	const materialNaht = materialP.clone();
	materialNaht.roughness = 0.3;
	const traeger = new THREE.Group();
	traeger.add(new THREE.Mesh(ballon.huelle, materialP));
	ballon.naehte.forEach((g) => traeger.add(new THREE.Mesh(g, materialNaht)));
	szeneP.add(traeger);
	// Nahes Licht oben links, das dem P folgt: Der Abfall über die Fläche ergibt den weichen Verlauf wie bei Ton.
	const nahlicht = new THREE.PointLight(0xfffcf0, 120, 0, 2);
	szeneP.add(nahlicht);

	// Weicher Schatten unter dem P, flach zur Kamera; dreht nicht mit.
	const schatten = new THREE.Mesh(
		new THREE.PlaneGeometry(1, 1),
		new THREE.MeshBasicMaterial({ map: schattenTextur('0, 27, 65'), transparent: true, depthWrite: false, opacity: 0 })
	);
	schatten.renderOrder = -1;
	szeneP.add(schatten);

	// Ruhelagen in Bühnenpixeln (Mitte x, y vom Bühnenmittelpunkt, h = Höhe des P). schatten: Deckkraft des Bodenschattens.
	// „anker“: Mitte und Höhe kommen von einem Element der aktiven Folie.
	const LAGEN = {
		wende: { x: 560, y: -10, z: 0, h: 380, rx: 0.2, ry: -0.55, rz: 0.1, blur: 0, alpha: 1, schweben: 1, schwenk: 0, schatten: 1 },
		usp: { x: 640, y: -40, z: 0, h: 400, rx: 0.16, ry: -0.6, rz: 0.12, blur: 0, alpha: 1, schweben: 1, schwenk: 0, schatten: 0 },
		rechts: { x: 640, y: 60, z: 0, h: 280, rx: 0.18, ry: -0.6, rz: 0.16, blur: 0, alpha: 1, schweben: 1, schwenk: 0, schatten: 0.9 },
		'ecke-or': { x: 880, y: -320, z: 0, h: 110, rx: 0.26, ry: -0.6, rz: 0.3, blur: 1.5, alpha: 1, schweben: 0, schwenk: 0, schatten: 0 },
		'ecke-ul': { x: -870, y: 300, z: 0, h: 120, rx: 0.22, ry: -0.42, rz: -0.18, blur: 1.5, alpha: 1, schweben: 0, schwenk: 0, schatten: 0 },
		'ecke-ur': { x: 860, y: 330, z: 0, h: 120, rx: -0.16, ry: -0.55, rz: 0.26, blur: 1.5, alpha: 1, schweben: 0, schwenk: 0, schatten: 0 },
		mitte: { x: 0, y: -110, z: 0, h: 380, rx: 0.14, ry: -0.4, rz: 0.04, blur: 0, alpha: 1, schweben: 1, schwenk: 0, schatten: 0 },
		schluss: { x: 560, y: -40, z: 0, h: 340, rx: 0.16, ry: -0.5, rz: 0.08, blur: 0, alpha: 1, schweben: 1, schwenk: 0, schatten: 0 },
		weg: { x: 300, y: -120, z: -60, h: 300, rx: 0.5, ry: -0.9, rz: 0.3, blur: 10, alpha: 0, schweben: 0, schwenk: 0, schatten: 0 }
	};
	const SCHLUESSEL = ['x', 'y', 'z', 'h', 'rx', 'ry', 'rz', 'blur', 'alpha', 'schweben', 'schwenk', 'schatten'];

	function lageAufloesen(name, folie) {
		const lage = Object.assign({ x: 0, y: 0, z: 0, h: 200, schatten: 0 }, LAGEN[name] || LAGEN.weg);
		if (lage.anker) {
			const el = folie.querySelector(lage.anker);
			const skala = buehne.getBoundingClientRect().width / BREITE;
			if (el && skala > 0) {
				const r = el.getBoundingClientRect();
				const b = buehne.getBoundingClientRect();
				lage.x = (r.left + r.width / 2 - b.left) / skala - BREITE / 2;
				lage.y = (r.top + r.height / 2 - b.top) / skala - HOEHE / 2;
				lage.h = r.height / skala;
			}
		}
		return lage;
	}

	const p = { aktuell: Object.assign({}, lageAufloesen('weg', document.body)), von: null, nach: null, start: 0, dauer: 1400, kurve: null };

	/* ---- Bewegung ---- */

	function hinHer(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
	function heraus(t) { return 1 - Math.pow(1 - t, 4); }

	let folienName = 'weg';
	let folieAktiv = null;
	let pErster = false;
	let pNeueFolie = false;
	let titelAktiv = false; // nur auf der Titelfolie atmet die Kulisse
	let atmen = 0;

	// Folienwechsel: Kulisse sofort; das P bewegt sich erst beim Aufbauschritt, der gleich danach gemeldet wird.
	function wechsel(index, folie, name, erster) {
		folienName = name;
		folieAktiv = folie;
		pErster = erster;
		pNeueFolie = true;
		titelAktiv = index === 0;
		const jetzt = performance.now();
		const sofort = standbild || ruhig.matches || erster; // erstes Laden: kein Auftritt

		const deckkraft = KULISSE_DECKKRAFT[folie.dataset.kulisse || 'voll'];
		kacheln.forEach((kachel, k) => {
			const lage = kulissenLage(index, k);
			if (sofort || !kachel.aktuell) {
				kachel.aktuell = Object.assign({}, lage);
				if (erster && !sofort) kachel.aktuell.z -= 4;
				kachel.von = erster && !sofort ? Object.assign({}, kachel.aktuell) : null;
				kachel.nach = lage;
				kachel.start = jetzt + k * 90;
			} else {
				kachel.von = Object.assign({}, kachel.aktuell); kachel.nach = lage; kachel.start = jetzt + k * 60;
			}
		});
		if (sofort) kulisseDeckkraft = { aktuell: deckkraft, von: deckkraft, nach: deckkraft, start: jetzt };
		else kulisseDeckkraft = { aktuell: kulisseDeckkraft.aktuell, von: kulisseDeckkraft.aktuell, nach: deckkraft, start: jetzt };
		anfordern();
	}

	// Aufbauschritt: das P geht zum Blickziel dieses Schritts, sonst in die Ruhelage der Folie.
	function zielVon(folie, schritt) {
		return lageAufloesen(folienName, folie);
	}
	function stand(folie, schritt) {
		if (folie !== folieAktiv) return;
		const ziel = zielVon(folie, schritt);
		// Das Layout kann sich während des Gleitens noch setzen (Schriftgrößen gehen über): Ziel jedes Bild neu messen.
		p.ziel = () => zielVon(folie, schritt);
		const jetzt = performance.now();
		const neueFolie = pNeueFolie;
		pNeueFolie = false;

		if (standbild || ruhig.matches || pErster) {
			Object.assign(p.aktuell, ziel);
			p.von = null;
		} else if (pErster) {
			// Erster Auftritt: steigt aus der Tiefe an seinen Platz.
			p.von = Object.assign({}, ziel, { y: ziel.y + 260, z: -10, rx: ziel.rx + 0.9, ry: ziel.ry - 0.6, alpha: 0, blur: 8 });
			p.nach = ziel; p.start = jetzt + 500; p.dauer = 2400; p.kurve = heraus;
			Object.assign(p.aktuell, p.von);
		} else if (p.aktuell.alpha < 0.05 && ziel.alpha > 0.5) {
			// Auftritt (zur Wende): steigt weich aus der Tiefe an seinen Platz.
			p.von = Object.assign({}, ziel, { y: ziel.y + 240, z: -12, rx: ziel.rx + 0.8, ry: ziel.ry - 0.7, alpha: 0, blur: 8, schatten: 0 });
			p.nach = ziel; p.start = jetzt + 250; p.dauer = 2400; p.kurve = heraus;
			Object.assign(p.aktuell, p.von);
		} else {
			// Gleitet ohne Umweg zum neuen Ziel; zwischen Folien etwas länger, damit der Blick mitgehen kann.
			p.von = Object.assign({}, p.aktuell); p.nach = ziel; p.start = jetzt + (neueFolie ? 150 : 0);
			p.dauer = neueFolie ? 1200 : 900; p.kurve = hinHer;
		}
		pErster = false;
		anfordern();
	}

	// Keine Mausbewegung mehr: die Bühne bleibt ruhig, auch wenn der Vortragende die Maus bewegt.
	const maus = { x: 0, y: 0, zx: 0, zy: 0 };

	/* ---- Bildschleife ---- */

	let geplant = false;
	let letzte = 0;
	const stil = { pBlur: -1, pAlpha: -1, kAlpha: -1 };

	function anfordern() {
		if (geplant) return;
		geplant = true;
		requestAnimationFrame(bild);
	}

	function zwischen(von, nach, e) {
		const o = {};
		for (const k in nach) o[k] = von[k] + (nach[k] - von[k]) * e;
		return o;
	}

	function bild(jetzt) {
		geplant = false;
		const dt = Math.min(0.1, (jetzt - (letzte || jetzt)) / 1000);
		letzte = jetzt;
		const t = jetzt / 1000;
		const still = ruhig.matches || standbild;
		let laeuft = false;

		const glatt = 1 - Math.exp(-dt * 2.2);
		maus.x += (maus.zx - maus.x) * glatt;
		maus.y += (maus.zy - maus.y) * glatt;
		if (Math.abs(maus.zx - maus.x) + Math.abs(maus.zy - maus.y) > 0.001) laeuft = true;

		/* P */
		if (p.von) {
			const f = Math.max(0, Math.min(1, (jetzt - p.start) / p.dauer));
			if (p.ziel && p.dauer < 2000) p.nach = p.ziel();
			const e = p.kurve(f);
			for (const k of SCHLUESSEL) p.aktuell[k] = p.von[k] + (p.nach[k] - p.von[k]) * e;
			if (f >= 1) p.von = null;
			laeuft = true;
		}
		const a = p.aktuell;
		const s = still ? 0 : a.schweben;
		const w = still ? 0 : a.schwenk;
		// Ballon: steigt und sinkt sanft, mit leichtem Nachschwingen (zwei überlagerte Takte)
		const y = a.y + (Math.sin(t * ZWEI_PI / 8.5) * 12 + Math.sin(t * ZWEI_PI / 3.7 + 1.1) * 2.5) * s;
		traeger.scale.setScalar(a.h / PX);
		{
			const g = a.h / 380; // Abstand des Nahlichts wächst mit der Größe des P
			nahlicht.position.set(a.x / PX - 4.2 * g, -y / PX + 5.2 * g, a.z + 8.5 * g);
			nahlicht.intensity = 14 * g * g;
		}
		traeger.position.set(a.x / PX, -y / PX, a.z);
		traeger.rotation.set(
			a.rx + (Math.sin(t * ZWEI_PI / 10.5 + 0.6) * 0.05 + Math.sin(t * ZWEI_PI / 4.3) * 0.008) * s + maus.y * 0.12,
			a.ry + (Math.sin(t * ZWEI_PI / 13.5 + 2.0) * 0.09) * s + Math.sin(t * ZWEI_PI / 16) * 0.42 * w + maus.x * 0.18,
			a.rz + (Math.sin(t * ZWEI_PI / 7.7 + 0.3) * 0.045 + Math.sin(t * ZWEI_PI / 3.1) * 0.006) * s
		);
		// Schatten: unter dem P, wird beim Hochschweben kleiner und heller.
		const hub = Math.sin(t * ZWEI_PI / 8.5) * s;
		schatten.position.set(a.x / PX, -(a.y + a.h * 0.66) / PX, a.z - 0.5);
		schatten.scale.set(a.h * (0.95 - hub * 0.06) / PX, a.h * 0.2 / PX, 1);
		schatten.material.opacity = Math.max(0, a.schatten * a.alpha * (0.5 - hub * 0.08));
		schatten.visible = schatten.material.opacity > 0.003;
		const pBlur = Math.round(a.blur * 10) / 10;
		if (pBlur !== stil.pBlur) { leinwandP.style.filter = pBlur > 0.05 ? 'blur(' + pBlur + 'px)' : 'none'; stil.pBlur = pBlur; }
		const pAlpha = Math.round(a.alpha * 100) / 100;
		if (pAlpha !== stil.pAlpha) { leinwandP.style.opacity = String(pAlpha); stil.pAlpha = pAlpha; }
		if (a.alpha > 0.002) rendererP.render(szeneP, kameraP);
		if (!still && a.alpha > 0.002 && (s > 0 || w > 0)) laeuft = true;

		/* Kulisse */
		atmen += ((titelAktiv && !still ? 1 : 0) - atmen) * (1 - Math.exp(-dt * 1.6));
		{
			const f = Math.min(1, (jetzt - kulisseDeckkraft.start) / 1100);
			kulisseDeckkraft.aktuell = kulisseDeckkraft.von + (kulisseDeckkraft.nach - kulisseDeckkraft.von) * hinHer(f);
			if (f < 1) laeuft = true;
		}
		const kAlpha = Math.round(kulisseDeckkraft.aktuell * 100) / 100;
		if (kAlpha !== stil.kAlpha) { leinwandKulisse.style.opacity = String(kAlpha); stil.kAlpha = kAlpha; }
		if (kulisseDeckkraft.aktuell > 0.002) {
			kacheln.forEach((kachel, k) => {
				if (kachel.von) {
					const f = Math.max(0, Math.min(1, (jetzt - kachel.start) / 1700));
					kachel.aktuell = zwischen(kachel.von, kachel.nach, hinHer(f));
					if (f >= 1) kachel.von = null;
					laeuft = true;
				}
				const l = kachel.aktuell;
				// Nur auf der Titelfolie schweben die Kacheln: langsam auf und ab, leicht kippend, mit einem kaum merklichen Atmen.
				const sw = atmen;
				const ph = kachel.phase;
				kachel.mesh.position.set(
					(l.x + Math.sin(t * ZWEI_PI / 11 + ph * 2) * 4 * sw) / PX,
					-(l.y + Math.sin(t * ZWEI_PI / 7.5 + ph) * 8 * sw) / PX,
					l.z + Math.sin(t * ZWEI_PI / 9 + ph * 3) * 0.3 * sw
				);
				kachel.mesh.rotation.set(
					l.rx + Math.sin(t * ZWEI_PI / 9 + ph) * 0.018 * sw,
					l.ry + Math.sin(t * ZWEI_PI / 11 + ph * 2) * 0.024 * sw,
					l.rz + Math.sin(t * ZWEI_PI / 13 + ph * 3) * 0.008 * sw
				);
				kachel.mesh.scale.setScalar(l.s * (1 + Math.sin(t * ZWEI_PI / 5.5 + ph) * 0.004 * sw));
			});
			rendererKulisse.render(szeneKulisse, kameraKulisse);
			if (atmen > 0.001) laeuft = true;
		}

		if (laeuft) anfordern();
	}

	/* ---- Anbindung an die Präsentation ---- */

	// Die Kulisse ist meist unscharf: halbe Auflösung reicht und spart Rechenzeit. Nur auf der Titelfolie steht sie scharf.
	let skalaJetzt = 1;
	let kulisseScharf = false;
	function kulisseAufloesen() {
		const dpr = window.devicePixelRatio || 1;
		rendererKulisse.setPixelRatio(kulisseScharf ? Math.min(1.5, dpr * skalaJetzt) : Math.min(1, dpr * skalaJetzt * 0.5));
		rendererKulisse.setSize(BREITE, HOEHE, false);
	}
	document.addEventListener('folie:wechsel', (e) => {
		const scharf = e.detail.index === 0;
		if (scharf !== kulisseScharf) { kulisseScharf = scharf; kulisseAufloesen(); anfordern(); }
	});

	document.addEventListener('buehne:skala', (e) => {
		const dpr = window.devicePixelRatio || 1;
		rendererP.setPixelRatio(Math.min(2, dpr * e.detail.skala));
		rendererP.setSize(BREITE, HOEHE, false);
		skalaJetzt = e.detail.skala;
		kulisseAufloesen();
		// Ankerlagen hängen von der Skalierung ab.
		if (folieAktiv && LAGEN[folienName] && LAGEN[folienName].anker) {
			Object.assign(p.aktuell, lageAufloesen(folienName, folieAktiv));
			if (p.von) p.nach = lageAufloesen(folienName, folieAktiv);
		}
		anfordern();
	});

	document.addEventListener('folie:wechsel', (e) => wechsel(e.detail.index, e.detail.folie, e.detail.p, e.detail.erster));
	document.addEventListener('folie:stand', (e) => stand(e.detail.folie, e.detail.stand));
	document.addEventListener('visibilitychange', () => { if (!document.hidden) anfordern(); });
	[leinwandP, leinwandKulisse].forEach((c) => {
		c.addEventListener('webglcontextlost', (e) => e.preventDefault());
		c.addEventListener('webglcontextrestored', anfordern);
	});
})();
