/* Steuerung der Präsentation: Skalierung der Bühne, Folienwechsel, Aufbauschritte, Tastatur, Klick, Wischen.

   Tasten:  → ↓ Leertaste Bild↓ Enter   weiter        ← ↑ Bild↑ Rücktaste   zurück
            Pos1 / Ende                 erste / letzte Folie
            Ziffern + Enter             zu Folie n springen
            F                           Vollbild        B oder .   Schwarzbild

   Adresse: #3 = Folie 3, #8.2 = Folie 8 im zweiten Aufbauschritt (zum Proben).
   Klick auf die Seitenzahl: Übersicht (js/uebersicht.js).
   Meldet jeden Wechsel als Ereignis „folie:wechsel“ (detail: index, folie, p, erster), jeden Schritt als „folie:stand“
   und jede neue Skalierung als „buehne:skala“ (detail: skala). */
(function () {
	'use strict';

	const BREITE = 1920;
	const HOEHE = 1080;
	const buehne = document.getElementById('buehne');
	const folien = Array.from(document.querySelectorAll('.folie'));
	const sprungAnzeige = document.getElementById('sprung');
	const seitenzahl = document.getElementById('seitenzahl');

	let index = -1;
	let stand = 0;

	/* ---- Skalierung ---- */

	function skalieren() {
		const skala = Math.min(window.innerWidth / BREITE, window.innerHeight / HOEHE);
		buehne.style.setProperty('--skala', skala);
		document.dispatchEvent(new CustomEvent('buehne:skala', { detail: { skala } }));
	}

	/* ---- Folien und Aufbauschritte ---- */

	function schritteVon(folie) {
		// data-schritte an der Folie: Schritte, die nur über data-stand im CSS wirken (ohne eigenes Element)
		let max = Number(folie.dataset.schritte) || 0;
		folie.querySelectorAll('[data-schritt]').forEach((el) => { max = Math.max(max, Number(el.dataset.schritt)); });
		folie.querySelectorAll('[data-nur]').forEach((el) => {
			el.dataset.nur.split(',').forEach((n) => { max = Math.max(max, Number(n)); });
		});
		return max;
	}

	// Setzt eine Folie (oder ihre Kopie in der Übersicht) auf einen Aufbauschritt.
	function standAnwenden(folie, wert) {
		folie.dataset.stand = String(wert);
		folie.querySelectorAll('[data-schritt]').forEach((el) => {
			el.classList.toggle('sichtbar', Number(el.dataset.schritt) <= wert);
		});
		// [data-nur="1,2"]: nur bei diesen Aufbauschritten sichtbar (Szenen, die einander ablösen).
		folie.querySelectorAll('[data-nur]').forEach((el) => {
			el.classList.toggle('an', el.dataset.nur.split(',').map(Number).includes(wert));
		});
	}

	function zeigen(neuerIndex, neuerStand) {
		neuerIndex = Math.max(0, Math.min(folien.length - 1, neuerIndex));
		const folie = folien[neuerIndex];
		const erster = index === -1;
		// Erstes Laden und Neuladen: alles steht sofort, ohne Auftritt. Ab dem ersten Wechsel laufen die Übergänge.
		if (erster) document.body.classList.add('erstbild');
		else document.body.classList.remove('erstbild');

		if (neuerIndex !== index) {
			folien.forEach((f, i) => {
				const aktiv = i === neuerIndex;
				f.classList.toggle('aktiv', aktiv);
				f.inert = !aktiv;
				f.setAttribute('aria-hidden', String(!aktiv));
			});
			document.body.dataset.thema = folie.dataset.thema || 'hell';
			document.body.classList.toggle('titelfolie', neuerIndex === 0);
			index = neuerIndex;
			if (seitenzahl) seitenzahl.innerHTML = (index + 1) + '<i>|</i>' + folien.length;
			document.dispatchEvent(new CustomEvent('folie:wechsel', {
				detail: { index, folie, p: folie.dataset.p || 'weg', erster }
			}));
		}

		stand = Math.max(0, Math.min(schritteVon(folie), neuerStand));
		standAnwenden(folie, stand);
		history.replaceState(null, '', '#' + (index + 1) + (stand ? '.' + stand : ''));
		document.dispatchEvent(new CustomEvent('folie:stand', { detail: { index, folie, stand } }));
	}

	function weiter() {
		if (stand < schritteVon(folien[index])) zeigen(index, stand + 1);
		else if (index < folien.length - 1) zeigen(index + 1, 0);
	}

	function zurueck() {
		if (stand > 0) zeigen(index, stand - 1);
		else if (index > 0) zeigen(index - 1, schritteVon(folien[index - 1]));
	}

	/* ---- Foliensprung über Ziffern ---- */

	let sprung = '';
	let sprungZeit = 0;

	function sprungSetzen(wert) {
		sprung = wert;
		sprungAnzeige.textContent = wert ? 'Folie ' + wert : '';
		clearTimeout(sprungZeit);
		if (wert) sprungZeit = setTimeout(() => sprungSetzen(''), 2500);
	}

	/* ---- Vollbild, Schwarzbild ---- */

	function vollbild() {
		if (document.fullscreenElement) document.exitFullscreen();
		else document.documentElement.requestFullscreen().catch(() => {});
	}

	function schwarzbild() {
		document.body.classList.toggle('schwarz');
	}

	/* ---- Eingaben ---- */

	document.addEventListener('keydown', (e) => {
		if (document.body.classList.contains('uebersicht-offen')) return; // die Übersicht bedient sich selbst
		if (e.altKey || e.ctrlKey || e.metaKey) return;
		const taste = e.key;

		if (/^[0-9]$/.test(taste)) { sprungSetzen((sprung + taste).slice(-2)); e.preventDefault(); return; }
		if (taste === 'Enter' && sprung) { zeigen(Number(sprung) - 1, 0); sprungSetzen(''); e.preventDefault(); return; }

		switch (taste) {
			case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Enter':
				weiter(); break;
			case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace':
				zurueck(); break;
			case 'Home': zeigen(0, 0); break;
			case 'End': zeigen(folien.length - 1, 0); break;
			case 'f': case 'F': vollbild(); break;
			case 'b': case 'B': case '.': schwarzbild(); break;
			case 'Escape': sprungSetzen(''); document.body.classList.remove('schwarz'); return;
			default: return;
		}
		e.preventDefault();
	});

	// Klick: weiter; ganz links (unter 12 % der Breite) zurück. Bedienelemente auf Folien bleiben unberührt.
	let wischEnde = 0;
	document.addEventListener('click', (e) => {
		if (performance.now() - wischEnde < 500) return;
		if (e.target.closest('a, button, input, select, textarea, [data-bedienbar], #seitenzahl, #uebersicht')) return;
		if (e.clientX < window.innerWidth * 0.12) zurueck(); else weiter();
	});

	// Wischen auf Touch-Geräten.
	let wischStart = null;
	document.addEventListener('touchstart', (e) => { wischStart = e.changedTouches[0]; }, { passive: true });
	document.addEventListener('touchend', (e) => {
		if (!wischStart) return;
		const dx = e.changedTouches[0].clientX - wischStart.clientX;
		const dy = e.changedTouches[0].clientY - wischStart.clientY;
		wischStart = null;
		if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
			wischEnde = performance.now();
			if (dx < 0) weiter(); else zurueck();
		}
	}, { passive: true });

	// Mauszeiger verschwindet, wenn er ruht.
	let mausZeit = 0;
	document.addEventListener('mousemove', () => {
		document.body.classList.remove('maus-ruht');
		clearTimeout(mausZeit);
		mausZeit = setTimeout(() => document.body.classList.add('maus-ruht'), 2000);
	});

	window.addEventListener('resize', skalieren);

	/* ---- Start: Folie und Schritt aus der Adresse (#3 oder #8.2), sonst die erste ---- */

	skalieren();
	const [ausFolie, ausStand] = location.hash.slice(1).split('.').map((t) => parseInt(t, 10));
	zeigen(Number.isFinite(ausFolie) ? ausFolie - 1 : 0, Number.isFinite(ausStand) ? ausStand : 0);

	window.Praesentation = { weiter, zurueck, zeigen, schritteVon, standAnwenden };
})();
