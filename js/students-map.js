/* Pragati German Academy — Our Route to Germany & Our Students (Boarding Pass Cards) */

(function () {
  'use strict';

  function isPlacedStatus(status) {
    return String(status || '').toLowerCase().indexOf('placed') !== -1;
  }

  function getOriginLabel(student) {
    if (student.hometown && String(student.hometown).trim() !== '') {
      return String(student.hometown).split(',')[0].trim();
    }
    return 'India';
  }

  function getDestinationLabel(student) {
    if (student.germanState && String(student.germanState).trim() !== '') {
      return String(student.germanState).trim();
    }
    return 'Germany';
  }

  function createPlaneSvg() {
    var svgNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'bp-plane-icon');

    var path = document.createElementNS(svgNS, 'path');
    path.setAttribute(
      'd',
      'M 18 10 C 18 10.8 16.8 11.2 14.8 11.2 L 11.8 11.2 L 7.4 18 L 5.4 18 L 7.8 11.2 L 4.2 11.2 L 2.4 13.4 L 1.2 13.4 L 2.2 10 L 1.2 6.6 L 2.4 6.6 L 4.2 8.8 L 7.8 8.8 L 5.4 2 L 7.4 2 L 11.8 8.8 L 14.8 8.8 C 16.8 8.8 18 9.2 18 10 Z'
    );
    path.setAttribute('fill', '#102c57');
    svg.appendChild(path);
    return svg;
  }

  function renderStudents(list) {
    var grid = document.getElementById('our-students-grid');
    if (!grid || !Array.isArray(list) || list.length === 0) return;

    grid.innerHTML = '';

    list.forEach(function (student) {
      if (!student || !student.name) return;

      var placed = isPlacedStatus(student.status);

      var card = document.createElement('article');
      card.className = 'boarding-card';

      // Top navy header bar
      var header = document.createElement('div');
      header.className = 'bp-header';

      var brand = document.createElement('span');
      brand.className = 'bp-brand';
      brand.textContent = 'PRAGATI GERMAN ACADEMY';

      var tag = document.createElement('span');
      tag.className = 'bp-tag';
      tag.textContent = 'BOARDING PASS';

      header.appendChild(brand);
      header.appendChild(tag);
      card.appendChild(header);

      // Card body
      var body = document.createElement('div');
      body.className = 'bp-body';

      var nameEl = document.createElement('h3');
      nameEl.className = 'bp-name';
      nameEl.textContent = student.name;
      body.appendChild(nameEl);

      // Route row: Origin ---- plane ---- Destination
      var routeRow = document.createElement('div');
      routeRow.className = 'bp-route';

      var fromEl = document.createElement('span');
      fromEl.className = 'bp-place';
      fromEl.textContent = getOriginLabel(student);

      var track = document.createElement('span');
      track.className = 'bp-track';
      track.setAttribute('aria-hidden', 'true');

      var lineLeft = document.createElement('span');
      lineLeft.className = 'bp-dashed-line';
      var lineRight = document.createElement('span');
      lineRight.className = 'bp-dashed-line';

      track.appendChild(lineLeft);
      track.appendChild(createPlaneSvg());
      track.appendChild(lineRight);

      var toEl = document.createElement('span');
      toEl.className = 'bp-place';
      toEl.textContent = getDestinationLabel(student);

      routeRow.appendChild(fromEl);
      routeRow.appendChild(track);
      routeRow.appendChild(toEl);
      body.appendChild(routeRow);

      // Dashed divider
      var divider = document.createElement('div');
      divider.className = 'bp-divider';
      divider.setAttribute('aria-hidden', 'true');
      body.appendChild(divider);

      // Status pill
      var statusEl = document.createElement('span');
      statusEl.className = 'bp-status ' + (placed ? 'is-placed' : 'is-contract');
      statusEl.textContent = placed ? 'PLACED' : 'CONTRACT RECEIVED';
      body.appendChild(statusEl);

      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    fetch('data/students.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('Failed to load students.json');
        return res.json();
      })
      .then(function (data) {
        if (Array.isArray(data) && data.length > 0) {
          renderStudents(data);
        }
      })
      .catch(function () {
        // Fallback HTML cards remain visible if opened via file://
      });
  });
})();
