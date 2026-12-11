/* sl-resenas · filtros por tipo de piel y foto, orden y "Ver más". Sin JS se ven las primeras reseñas. */
if (!customElements.get('sl-resenas')) {
  customElements.define('sl-resenas', class extends HTMLElement {
    connectedCallback() {
      const movil = window.matchMedia('(max-width: 749px)').matches;
      this.max = parseInt(movil ? this.dataset.maxMovil : this.dataset.max, 10) || 3;
      this.visibles = this.max;
      this.filtro = '';
      this.lista = this.querySelector('[data-lista]');
      this.items = Array.from(this.lista.children);
      this.mas = this.querySelector('[data-mas]');
      this.conteo = this.querySelector('[data-conteo]');
      this.querySelectorAll('[data-filtro]').forEach((b) => b.addEventListener('click', () => {
        this.querySelectorAll('[data-filtro]').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
        this.filtro = b.dataset.filtro;
        this.visibles = this.max;
        this.pintar();
      }));
      const orden = this.querySelector('[data-orden]');
      if (orden) orden.addEventListener('change', () => { this.ordenar(orden.value); this.pintar(); });
      if (this.mas) this.mas.addEventListener('click', () => { this.visibles += this.max; this.pintar(); });
      this.pintar();
    }
    ordenar(por) {
      const clave = por === 'nota' ? 'nota' : 'fecha';
      const pos = new Map(this.items.map((li, i) => [li, i]));
      const ordenados = [...this.items].sort((a, b) => (Number(b.dataset[clave]) - Number(a.dataset[clave])) || (pos.get(a) - pos.get(b)));
      ordenados.forEach((li) => this.lista.appendChild(li));
    }
    pintar() {
      const pasa = (li) => !this.filtro || (this.filtro === 'foto' ? li.dataset.foto === '1' : li.dataset.piel === this.filtro);
      let n = 0;
      Array.from(this.lista.children).forEach((li) => {
        const ok = pasa(li);
        if (ok) n += 1;
        li.hidden = !ok || n > this.visibles;
      });
      if (this.mas) this.mas.hidden = n <= this.visibles;
      if (this.conteo) this.conteo.textContent = this.conteo.dataset.texto.replace('[n]', n);
    }
  });
}
