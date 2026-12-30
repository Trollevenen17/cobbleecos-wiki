// La barra de nueve huecos (con las teclas 1 a 9, como en el juego), el teclado, los dos buscadores y los botones de copiar.
(() => {
	const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];

	// ---------------------------------------------------------------- la barra
	const barra = $('.barra'), nombre = $('.barra .nombre'), xp = $('.barra .xp'), nivel = $('.barra .xp b'), huecos = $$('.barra a');
	const tramos = huecos.map(a => document.getElementById(a.hash.slice(1)));
	let ahora = -1, encima = null;
	let apaga = 0;
	const escribe = () => {                                            // el nombre sale al cambiar de hueco y se va solo, como en el juego
		const a = encima || huecos[ahora];
		if (a) nombre.textContent = a.dataset.nombre;
		nombre.classList.toggle('ver', !!a);
		clearTimeout(apaga);
		if (!encima) apaga = setTimeout(() => nombre.classList.remove('ver'), 1800);
	};
	function mira() {
		const y = scrollY + innerHeight * .45, fin = document.documentElement.scrollHeight - innerHeight;
		let i = -1;
		tramos.forEach((t, k) => { if (t.getBoundingClientRect().top + scrollY <= y) i = k; });
		xp.style.setProperty('--hecho', `${Math.min(100, scrollY / Math.max(1, fin) * 100)}%`);
		if (i === ahora) return;
		ahora = i;
		nivel.textContent = i < 0 ? '' : i + 1;
		huecos.forEach((a, k) => { if (k === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
		escribe();
	}
	let pedido = 0;
	const pide = () => { pedido ||= requestAnimationFrame(() => { pedido = 0; mira(); }); };
	addEventListener('scroll', pide, { passive: true });
	new ResizeObserver(pide).observe(document.body);
	for (const a of huecos) {
		a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { encima = a; escribe(); } });
		a.addEventListener('pointerleave', () => { encima = null; escribe(); });
	}
	mira();

	// ---------------------------------------------------------------- el teclado: se pulsa aquí o de verdad
	const teclas = new Map($$('button.t').map(b => [b.dataset.t, b])), dice = $('.teclado .dice');
	const CODIGOS = { CapsLock: 'caps.lock', AltLeft: 'left.alt', ArrowUp: 'up', ArrowDown: 'down' };
	const pulsa = b => {
		teclas.forEach(x => x.classList.toggle('puesta', x === b));
		$('b', dice).textContent = b.dataset.n;
		$('span', dice).textContent = b.dataset.que;
	};
	teclas.forEach(b => { b.addEventListener('click', () => pulsa(b)); b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && pulsa(b)); });
	pulsa(teclas.get('j'));
	addEventListener('keydown', e => {
		if (e.ctrlKey || e.metaKey || e.target.closest('input, textarea')) return;
		const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
		if (n) return void tramos[n[1] - 1].scrollIntoView();
		const caja = dice.getBoundingClientRect();
		if (!caja.height || caja.bottom < 0 || caja.top > innerHeight) return;                 // solo con el teclado a la vista
		const b = teclas.get(CODIGOS[e.code] || (/^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : e.code.toLowerCase()));
		if (!b) return;
		if (/^(Arrow|F\d|Alt)/.test(e.code) && e.code !== 'F5') e.preventDefault();
		pulsa(b);
	});

	// ---------------------------------------------------------------- buscar, sin fijarse en mayúsculas ni tildes
	const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ');
	const cuenta = (salida, n) => { salida.textContent = n ? (n === 1 ? salida.dataset.una : salida.dataset.varias.replace('{n}', n)) : salida.dataset.nada; };
	const tiene = (texto, palabras) => palabras.every(p => texto.includes(p));

	const qm = $('#q-misiones'), om = $('output[for=q-misiones]');
	const capitulos = $$('.capitulo').map(d => ({ d, titulo: llano($('summary b', d).textContent), misiones: $$('li', d).map(li => ({ li, texto: llano(li.textContent) })) }));
	function buscaMisiones() {
		const palabras = llano(qm.value).split(' ').filter(Boolean);
		let total = 0;
		for (const c of capitulos) {
			let suyas = 0;
			for (const m of c.misiones) {
				const si = !palabras.length || tiene(c.titulo + ' ' + m.texto, palabras);
				m.li.hidden = !si;
				suyas += si;
			}
			c.d.hidden = !suyas;
			if (palabras.length) c.d.open = suyas > 0; else c.d.open = false;
			total += suyas;
		}
		if (palabras.length) cuenta(om, total); else om.textContent = '';
	}
	qm.addEventListener('input', buscaMisiones);

	const POCOS = 12, todos = $('.todos');
	let cortos = true;
	const qr = $('#q-raros'), or = $('output[for=q-raros]'), fichas = $$('.fichas button'), raros = $$('.raros li').map(li => ({ li, g: li.dataset.g, texto: llano(li.textContent) }));
	function buscaRaros() {
		const palabras = llano(qr.value).split(' ').filter(Boolean), puestas = fichas.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.g);
		let total = 0;
		for (const r of raros) {
			const si = (!puestas.length || puestas.includes(r.g)) && tiene(r.texto, palabras);
			total += si;
			r.li.hidden = !si || cortos && !palabras.length && !puestas.length && total > POCOS;                 // de primeras, unos pocos; al buscar, todos los que haya
		}
		todos.hidden = !cortos || palabras.length > 0 || puestas.length > 0;
		cuenta(or, total);
	}
	todos.addEventListener('click', () => { cortos = false; buscaRaros(); raros[POCOS].li.scrollIntoView({ block: 'center' }); });
	qr.addEventListener('input', buscaRaros);
	for (const b of fichas) b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); buscaRaros(); });
	$$('.busca').forEach(b => { b.hidden = false; });
	buscaRaros();

	for (const b of $$('.copia')) {
		const antes = b.textContent;
		b.addEventListener('click', async () => {
			try { await navigator.clipboard.writeText(b.dataset.copia); } catch { return getSelection().selectAllChildren(b.previousElementSibling); }
			b.textContent = b.dataset.hecho;
			b.classList.add('hecho');
			setTimeout(() => { b.textContent = antes; b.classList.remove('hecho'); }, 1800);
		});
	}
})();
