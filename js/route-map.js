/* Pragati German Academy — Interactive Route Map (Patna, Bihar -> Germany)
   Reads placed students from data/placements.json.
   Expected fields per entry: name, city, latitude, longitude, year, photo (optional).
*/

(function () {
  'use strict';

  var STAGE_W = 640;
  var STAGE_H = 540;

  // Layout inside the 640x540 SVG stage (must match CSS positioning of .germany-map-wrap and .india-map-card)
  var DE_RECT = { x: 236, y: 0, w: 404, h: 538.67 }; // right:0, top:0, width:63.125%, aspect 420:560
  var IN_RECT = { x: 10, y: 196, w: 170, h: 191.25 }; // India SVG inside card (must match calculated Patna anchor below)

  // Web Mercator projection metadata produced directly by scratch/build_maps.py
  var DE_META = {
    viewW: 420,
    viewH: 560,
    scale: 2446.973828835234,
    ox: 14.27038164318401,
    oy: 14.0,
    x0: 0.10248573367710703,
    y1: 1.1559702337475688
  };

  var IN_PATNA_SVG = { x: 183.93, y: 148.08, viewW: 320, viewH: 360 };

  var MAIN_CITIES = [
    { name: 'Hamburg', lat: 53.5511, lon: 9.9937, labelSide: 'right' },
    { name: 'Berlin', lat: 52.5200, lon: 13.4050, labelSide: 'left' },
    { name: 'Cologne', lat: 50.9375, lon: 6.9603, labelSide: 'right' },
    { name: 'Frankfurt', lat: 50.1109, lon: 8.6821, labelSide: 'right' },
    { name: 'Stuttgart', lat: 48.7758, lon: 9.1829, labelSide: 'right' },
    { name: 'Munich', lat: 48.1351, lon: 11.5820, labelSide: 'right' }
  ];

  function mercX(lon) {
    return (lon * Math.PI) / 180;
  }

  function mercY(lat) {
    var clamped = Math.max(-85, Math.min(85, lat));
    var rad = (clamped * Math.PI) / 180;
    return Math.log(Math.tan(Math.PI / 4 + rad / 2));
  }

  function projectGermanyToSvg(lat, lon) {
    return {
      x: DE_META.ox + (mercX(lon) - DE_META.x0) * DE_META.scale,
      y: DE_META.oy + (DE_META.y1 - mercY(lat)) * DE_META.scale
    };
  }

  function projectGermanyToStage(lat, lon) {
    var pt = projectGermanyToSvg(lat, lon);
    return {
      x: DE_RECT.x + (pt.x / DE_META.viewW) * DE_RECT.w,
      y: DE_RECT.y + (pt.y / DE_META.viewH) * DE_RECT.h
    };
  }

  function getPatnaStagePoint(stageEl, patnaEl) {
    if (stageEl && patnaEl) {
      var sRect = stageEl.getBoundingClientRect();
      var pRect = patnaEl.getBoundingClientRect();
      if (sRect.width > 0 && sRect.height > 0 && pRect.width > 0) {
        return {
          x: ((pRect.left + pRect.width / 2 - sRect.left) / sRect.width) * STAGE_W,
          y: ((pRect.top + pRect.height / 2 - sRect.top) / sRect.height) * STAGE_H
        };
      }
    }
    return {
      x: IN_RECT.x + (IN_PATNA_SVG.x / IN_PATNA_SVG.viewW) * IN_RECT.w,
      y: IN_RECT.y + (IN_PATNA_SVG.y / IN_PATNA_SVG.viewH) * IN_RECT.h
    };
  }

  function buildFlightArcD(start, end) {
    var dx = end.x - start.x;
    var dy = end.y - start.y;
    var lift = Math.max(70, Math.min(160, Math.abs(dx) * 0.34));
    var c1x = start.x + dx * 0.32;
    var c1y = Math.min(start.y, end.y) - lift;
    var c2x = start.x + dx * 0.72;
    var c2y = Math.min(start.y, end.y) - lift * 0.55;
    return (
      'M ' + start.x.toFixed(1) + ' ' + start.y.toFixed(1) +
      ' C ' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) +
      ', ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) +
      ', ' + end.x.toFixed(1) + ' ' + end.y.toFixed(1)
    );
  }

  function groupPlacementsByCity(entries) {
    var map = new Map();
    entries.forEach(function (item) {
      if (!item || typeof item.name !== 'string' || typeof item.city !== 'string') return;
      var lat = Number(item.latitude);
      var lon = Number(item.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      var cityName = item.city.trim();
      var key = cityName.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          key: key,
          city: cityName,
          lat: lat,
          lon: lon,
          students: []
        });
      }
      map.get(key).students.push({
        name: item.name.trim(),
        year: item.year != null ? String(item.year).trim() : '',
        photo: typeof item.photo === 'string' ? item.photo.trim() : ''
      });
    });
    return Array.from(map.values());
  }

  document.addEventListener('DOMContentLoaded', function () {
    var stage = document.getElementById('route-map-stage');
    if (!stage) return;

    var mainLayer = document.getElementById('route-main-cities');
    var placementLayer = document.getElementById('route-placement-markers');
    var flightPath = document.getElementById('route-flight-path');
    var planeGroup = document.getElementById('route-flight-plane');
    var patnaMarker = document.getElementById('route-patna-anchor');
    var cardSlot = document.getElementById('route-student-card');

    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var groups = [];
    var activeIndex = 0;
    var hovered = false;
    var clickedPause = false;
    var rotateTimer = null;
    var currentTarget = { lat: 50.1109, lon: 8.6821 }; // default Frankfurt arc when placements file is empty

    function updateFlightPath(lat, lon) {
      currentTarget = { lat: lat, lon: lon };
      var start = getPatnaStagePoint(stage, patnaMarker);
      var end = projectGermanyToStage(lat, lon);
      var d = buildFlightArcD(start, end);
      flightPath.setAttribute('d', d);

      if (planeGroup) {
        planeGroup.style.offsetPath = 'path("' + d + '")';
        if (reducedMotion) {
          planeGroup.classList.remove('is-flying');
          planeGroup.style.offsetDistance = '92%';
        } else {
          planeGroup.classList.remove('is-flying');
          // restart CSS flight animation cleanly along the newly selected city arc
          void planeGroup.getBoundingClientRect();
          planeGroup.classList.add('is-flying');
        }
      }
    }

    function renderMainCities() {
      mainLayer.innerHTML = '';
      MAIN_CITIES.forEach(function (city) {
        var pt = projectGermanyToSvg(city.lat, city.lon);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'de-city-pin' + (city.labelSide === 'left' ? ' label-left' : '');
        btn.style.left = ((pt.x / DE_META.viewW) * 100).toFixed(2) + '%';
        btn.style.top = ((pt.y / DE_META.viewH) * 100).toFixed(2) + '%';
        btn.setAttribute('aria-label', 'Show route to ' + city.name);

        var dot = document.createElement('span');
        dot.className = 'de-city-dot';
        dot.setAttribute('aria-hidden', 'true');

        var label = document.createElement('span');
        label.className = 'de-city-label';
        label.textContent = city.name;

        btn.appendChild(dot);
        btn.appendChild(label);
        btn.addEventListener('click', function () {
          clickedPause = true;
          stopRotation();
          if (groups.length === 0) {
            setActiveMainCity(city.name);
            updateFlightPath(city.lat, city.lon);
          }
        });
        mainLayer.appendChild(btn);
      });
    }

    function setActiveMainCity(name) {
      Array.prototype.forEach.call(mainLayer.querySelectorAll('.de-city-pin'), function (el) {
        var lbl = el.querySelector('.de-city-label');
        el.classList.toggle('is-active', lbl && lbl.textContent === name);
      });
    }

    function renderStudentCard(group) {
      if (!cardSlot) return;
      if (!group || !group.students || group.students.length === 0) {
        cardSlot.hidden = true;
        cardSlot.innerHTML = '';
        return;
      }

      cardSlot.hidden = false;
      cardSlot.innerHTML = '';

      var header = document.createElement('div');
      header.className = 'placement-card-head';

      var flag = document.createElement('span');
      flag.className = 'de-flag-dot';
      flag.setAttribute('aria-hidden', 'true');
      ['flag-de-black', 'flag-de-red', 'flag-de-gold'].forEach(function (cls) {
        var bar = document.createElement('span');
        bar.className = cls;
        flag.appendChild(bar);
      });

      var titleWrap = document.createElement('div');
      var cityHeading = document.createElement('strong');
      cityHeading.textContent = group.city;
      var countSub = document.createElement('span');
      countSub.textContent =
        group.students.length === 1
          ? '1 placed student'
          : group.students.length + ' placed students';
      titleWrap.appendChild(cityHeading);
      titleWrap.appendChild(countSub);

      header.appendChild(flag);
      header.appendChild(titleWrap);
      cardSlot.appendChild(header);

      var list = document.createElement('ul');
      list.className = 'placement-student-list';
      group.students.forEach(function (student) {
        var li = document.createElement('li');
        li.className = 'placement-student-row';

        if (student.photo) {
          var img = document.createElement('img');
          img.src = student.photo;
          img.alt = student.name;
          img.className = 'placement-student-photo';
          li.appendChild(img);
        }

        var meta = document.createElement('div');
        var nameEl = document.createElement('span');
        nameEl.className = 'placement-student-name';
        nameEl.textContent = student.name;
        meta.appendChild(nameEl);

        if (student.year) {
          var yearEl = document.createElement('span');
          yearEl.className = 'placement-student-year';
          yearEl.textContent = ' · ' + student.year;
          meta.appendChild(yearEl);
        }

        li.appendChild(meta);
        list.appendChild(li);
      });
      cardSlot.appendChild(list);

      if (clickedPause && groups.length > 1 && !reducedMotion) {
        var resumeBtn = document.createElement('button');
        resumeBtn.type = 'button';
        resumeBtn.className = 'placement-resume-btn';
        resumeBtn.textContent = 'Resume auto-rotate';
        resumeBtn.addEventListener('click', function () {
          clickedPause = false;
          startRotation();
          resumeBtn.remove();
        });
        cardSlot.appendChild(resumeBtn);
      }
    }

    function selectGroup(index, fromClick) {
      if (groups.length === 0) return;
      activeIndex = ((index % groups.length) + groups.length) % groups.length;
      var group = groups[activeIndex];

      if (fromClick) {
        clickedPause = true;
        stopRotation();
      }

      Array.prototype.forEach.call(placementLayer.querySelectorAll('.placement-marker'), function (btn, idx) {
        var active = idx === activeIndex;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      updateFlightPath(group.lat, group.lon);
      renderStudentCard(group);
    }

    function renderPlacementMarkers() {
      placementLayer.innerHTML = '';
      groups.forEach(function (group, idx) {
        var pt = projectGermanyToSvg(group.lat, group.lon);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'placement-marker';
        btn.style.left = ((pt.x / DE_META.viewW) * 100).toFixed(2) + '%';
        btn.style.top = ((pt.y / DE_META.viewH) * 100).toFixed(2) + '%';
        var label =
          group.students.length > 1
            ? group.city + ' (' + group.students.length + ' students)'
            : group.city + ' (1 student)';
        btn.setAttribute('aria-label', label);
        btn.setAttribute('aria-pressed', idx === activeIndex ? 'true' : 'false');

        var badge = document.createElement('span');
        badge.className = 'placement-marker-dot' + (group.students.length > 1 ? ' has-count' : '');
        if (group.students.length > 1) {
          badge.textContent = String(group.students.length);
        }
        btn.appendChild(badge);

        btn.addEventListener('click', function () {
          selectGroup(idx, true);
        });
        placementLayer.appendChild(btn);
      });
    }

    function stopRotation() {
      if (rotateTimer) {
        clearInterval(rotateTimer);
        rotateTimer = null;
      }
    }

    function startRotation() {
      stopRotation();
      if (reducedMotion || hovered || clickedPause || groups.length <= 1) return;
      rotateTimer = setInterval(function () {
        selectGroup(activeIndex + 1, false);
      }, 4000);
    }

    stage.addEventListener('mouseenter', function () {
      hovered = true;
      stopRotation();
    });
    stage.addEventListener('mouseleave', function () {
      hovered = false;
      startRotation();
    });

    if (cardSlot) {
      cardSlot.addEventListener('mouseenter', function () {
        hovered = true;
        stopRotation();
      });
      cardSlot.addEventListener('mouseleave', function () {
        hovered = false;
        startRotation();
      });
    }

    window.addEventListener('resize', function () {
      updateFlightPath(currentTarget.lat, currentTarget.lon);
    });

    // Initial render
    renderMainCities();

    fetch('data/placements.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('placements fetch failed');
        return res.json();
      })
      .then(function (data) {
        groups = Array.isArray(data) ? groupPlacementsByCity(data) : [];
        if (groups.length > 0) {
          // Dim default main-city dots slightly only if placements exist? Keep both clear; highlight active placement.
          renderPlacementMarkers();
          selectGroup(0, false);
          startRotation();
        } else {
          // Empty file: show clean map without any student cards
          renderStudentCard(null);
          setActiveMainCity('Frankfurt');
          updateFlightPath(50.1109, 8.6821);
        }
      })
      .catch(function () {
        renderStudentCard(null);
        setActiveMainCity('Frankfurt');
        updateFlightPath(50.1109, 8.6821);
      });
  });
})();
