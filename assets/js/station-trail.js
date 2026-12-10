/* The path and its buttons share the SVG viewport's coordinate system. */
class StationTrail extends HTMLElement {
  connectedCallback() {
    this.observer = new ResizeObserver(() => this.draw());
    this.observer.observe(this);
    this.querySelectorAll('b').forEach(marker => this.observer.observe(marker));
    this.draw();
  }

  disconnectedCallback() { this.observer.disconnect(); }

  draw() {
    const svg = this.querySelector('svg.trail-line');
    if (!svg || !this.clientWidth) return;
    const inverse = svg.getScreenCTM()?.inverse();
    if (!inverse) return;
    const positions = Array.from(this.querySelectorAll('.station-mark'), marker => {
      const box = marker.getBoundingClientRect();
      return new DOMPoint(box.x + box.width / 2, box.y + box.height / 2).matrixTransform(inverse);
    });
    if (!positions.length) return;
    const complete = [];
    const visits = [...this.querySelectorAll('button,a')].map(item=>item.hasAttribute('data-visited'));
    let path = 'M ' + positions[0].x + ' ' + positions[0].y;
    for (let i = 1; i < positions.length; i++) {
      const a = positions[i - 1], b = positions[i];
      const turning = Math.abs(a.x - b.x) < 1;
      // At the end of a row a U-turn passes outside both labels.
      const handle = turning ? (a.x > this.clientWidth / 2 ? 1 : -1) *
        Math.min(72, a.x, this.clientWidth - a.x) : (b.x - a.x) / 2;
      const endHandle = turning ? handle : -handle;
      const segment = ' C ' + (a.x + handle) + ' ' + a.y + ' ' + (b.x + endHandle) + ' ' + b.y + ' ' + b.x + ' ' + b.y;
      path += segment;
      if (visits[i-1] && visits[i]) complete.push('M ' + a.x+' '+a.y+segment);
    }
    svg.querySelector('path').setAttribute('d',path);
    svg.querySelector('.trail-visited')?.setAttribute('d',complete.join(' '));
  }
}
customElements.define('station-trail', StationTrail);

function renderStations(items) {
  const buttons = items.map(({label,icon,key,url,current,done},i) => {
    const columns = [2,4].map(count => {
      const row = Math.floor(i/count);
      const column = row % 2 ? count-i%count : 1+i%count;
      return '--col'+count+':'+column+';--row'+count+':'+(row+1);
    }).join(';');
    const face = '<b class="station-mark"><svg class="icon" aria-hidden="true"><use href="#'+icon+'"/></svg></b><span>'+escapeStudy(label)+'</span>';
    return url ? '<a style="'+columns+'" href="'+escapeStudy(url)+'" target="_blank" rel="noopener">'+face+'</a>' :
      '<button type="button" style="'+columns+'" data-key="'+escapeStudy(key)+'"'+
        (current?' aria-current="step"':'')+(done?' data-visited':'')+'>'+face+'</button>';
  });
  return '<station-trail class="stations" style="--count:'+items.length+'"><svg class="trail-line" aria-hidden="true" focusable="false"><path/><path class="trail-visited" pathLength="1"/></svg>'+buttons.join('')+'</station-trail>';
}
