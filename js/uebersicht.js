/* Übersicht: Klick auf die Seitenzahl öffnet alle Folien als Vorschaubilder.
   Ein Klick auf das Bild springt zum Anfang der Folie, ein Klick auf „6.1“ in den ersten Aufbauschritt (wie index.html#6.1).
   Fährt die Maus über „6.1“, zeigt das Bild dieser Folie schon diesen Schritt.
   Die Vorschaubilder sind verkleinerte Kopien der echten Folien (ohne Bewegung), sie entstehen beim ersten Öffnen. */
(function () {
	'use strict';

	const P = window.Praesentation;
	const buehne = document.getElementById('buehne');
	const zahl = document.getElementById('seitenzahl');
	if (!P || !buehne || !zahl) return;

	const folien = Array.from(document.querySelectorAll('#folien > .folie'));
	const BREITE = 296;
	let wurzel = null;
	let hier = { index: 0, stand: 0 };
	const zellen = [];

	function element(tag, klasse, text) {
		const el = document.createElement(tag);
		if (klasse) el.className = klasse;
		if (text !== undefined) el.textContent = text;
		return el;
	}

	function kopieVon(folie) {
		const k = folie.cloneNode(true);
		k.classList.add('aktiv');
		k.removeAttribute('inert');
		k.setAttribute('aria-hidden', 'true');
		k.querySelectorAll('video').forEach((v) => {
			const platz = element('div', v.className);
			v.replaceWith(platz);
		});
		return k;
	}

	function bauen() {
		wurzel = element('div');
		wurzel.id = 'uebersicht';
		wurzel.setAttribute('role', 'dialog');
		wurzel.setAttribute('aria-label', 'Folienübersicht');
		wurzel.inert = true;

		const kopf = element('header', 'ue-kopf');
		kopf.appendChild(element('h2', '', 'Folien'));
		kopf.appendChild(element('p', '', 'Bild: zum Anfang der Folie · 6.1: zu diesem Schritt · Esc schließt'));
		wurzel.appendChild(kopf);

		const raster = element('ol', 'ue-raster');
		folien.forEach((folie, i) => {
			const schritte = P.schritteVon(folie);
			const zelle = element('li', 'ue-zelle');
			const knopf = element('button', 'ue-bild');
			knopf.type = 'button';
			knopf.setAttribute('aria-label', 'Folie ' + (i + 1) + ': ' + (folie.getAttribute('aria-label') || ''));

			const mini = element('div', 'ue-mini standbild');
			if (folie.dataset.thema === 'dunkel') mini.dataset.thema = 'dunkel';
			const flaeche = element('div', 'ue-flaeche');
			flaeche.style.transform = 'scale(' + (BREITE / 1920) + ')';
			const kopie = kopieVon(folie);
			P.standAnwenden(kopie, 0);
			flaeche.appendChild(kopie);
			mini.appendChild(flaeche);
			knopf.appendChild(mini);
			knopf.addEventListener('click', () => springen(i, 0));
			zelle.appendChild(knopf);

			const fuss = element('div', 'ue-fuss');
			fuss.appendChild(element('b', '', String(i + 1)));
			fuss.appendChild(element('span', '', folie.getAttribute('aria-label') || ''));
			zelle.appendChild(fuss);

			const chips = element('div', 'ue-schritte');
			const knoepfe = [];
			for (let s = 1; s <= schritte; s++) {
				const chip = element('button', 'ue-schritt', i + 1 + '.' + s);
				chip.type = 'button';
				chip.setAttribute('aria-label', 'Folie ' + (i + 1) + ', Schritt ' + s);
				chip.addEventListener('click', () => springen(i, s));
				chip.addEventListener('mouseenter', () => P.standAnwenden(kopie, s));
				chip.addEventListener('mouseleave', () => P.standAnwenden(kopie, 0));
				chip.addEventListener('focus', () => P.standAnwenden(kopie, s));
				chip.addEventListener('blur', () => P.standAnwenden(kopie, 0));
				chips.appendChild(chip);
				knoepfe[s] = chip;
			}
			zelle.appendChild(chips);
			raster.appendChild(zelle);
			zellen.push({ zelle, knopf, knoepfe });
		});
		wurzel.appendChild(raster);

		// Klick neben die Folien schließt.
		wurzel.addEventListener('click', (e) => { if (!e.target.closest('.ue-zelle')) schliessen(); });
		buehne.appendChild(wurzel);
	}

	function markieren() {
		zellen.forEach(({ zelle, knoepfe }, i) => {
			zelle.classList.toggle('hier', i === hier.index);
			knoepfe.forEach((chip, s) => chip && chip.classList.toggle('hier', i === hier.index && s === hier.stand));
		});
	}

	function offen() { return document.body.classList.contains('uebersicht-offen'); }

	function oeffnen() {
		if (!wurzel) bauen();
		const aktiv = folien.findIndex((f) => f.classList.contains('aktiv'));
		if (aktiv >= 0) hier = { index: aktiv, stand: Number(folien[aktiv].dataset.stand) || 0 };
		markieren();
		document.body.classList.add('uebersicht-offen');
		wurzel.classList.add('offen');
		wurzel.inert = false;
		const ziel = zellen[hier.index];
		if (ziel) ziel.knopf.focus({ preventScroll: true });
	}

	function schliessen() {
		if (!wurzel) return;
		document.body.classList.remove('uebersicht-offen');
		wurzel.classList.remove('offen');
		wurzel.inert = true;
		if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
	}

	function springen(i, s) {
		schliessen();
		P.zeigen(i, s);
	}

	zahl.addEventListener('click', () => { if (offen()) schliessen(); else oeffnen(); });
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape' && offen()) { schliessen(); e.preventDefault(); }
	});
	document.addEventListener('folie:stand', (e) => {
		hier = { index: e.detail.index, stand: e.detail.stand };
		if (wurzel) markieren();
	});
})();
