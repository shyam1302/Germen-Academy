/* Pragati German Academy — Site Script
   Edit ACADEMY_CONFIG once with your real WhatsApp number (digits only, with country code, e.g. "919876543210").
*/

const ACADEMY_CONFIG = {
  academyName: 'Pragati German Academy',
  whatsappNumber: '4915204696751', // Germany country code + WhatsApp number
  defaultMessage: 'Hello, I would like details about the German A1 to B2 batch at Pragati German Academy.'
};

function getCleanWhatsappDigits() {
  const digits = (ACADEMY_CONFIG.whatsappNumber || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits : '';
}

function buildWhatsappUrl(message) {
  const digits = getCleanWhatsappDigits();
  if (!digits) {
    return null;
  }
  return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(message);
}

function showWhatsappSetupNotice(sampleMessage) {
  let banner = document.getElementById('wa-notice');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'wa-notice';
    banner.className = 'wa-notice';
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');
    banner.innerHTML =
      '<p><strong>WhatsApp number not added yet.</strong> Open <code>js/main.js</code> and replace <code>[WhatsApp Number]</code> in <code>ACADEMY_CONFIG</code> with your real number (example: <code>919876543210</code>). Then all WhatsApp buttons will open chat directly.</p>' +
      '<p id="wa-notice-msg"></p>' +
      '<button type="button" class="wa-notice-close">Close</button>';
    document.body.appendChild(banner);
    banner.querySelector('.wa-notice-close').addEventListener('click', function () {
      banner.classList.remove('is-visible');
    });
  }
  const msgEl = document.getElementById('wa-notice-msg');
  if (msgEl && sampleMessage) {
    msgEl.textContent = 'Ready message: "' + sampleMessage + '"';
  }
  banner.classList.add('is-visible');
}

document.addEventListener('DOMContentLoaded', function () {
  // Mobile menu toggle
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      const isOpen = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A' && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // WhatsApp direct links (set href immediately on load so hover, tap, and right-click all use the live number)
  const waLinks = document.querySelectorAll('[data-whatsapp]');
  waLinks.forEach(function (link) {
    const customMsg = link.getAttribute('data-whatsapp') || ACADEMY_CONFIG.defaultMessage;
    const url = buildWhatsappUrl(customMsg);
    if (url) {
      link.setAttribute('href', url);
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener');
    }
    link.addEventListener('click', function (e) {
      const liveUrl = buildWhatsappUrl(link.getAttribute('data-whatsapp') || ACADEMY_CONFIG.defaultMessage);
      if (!liveUrl) {
        e.preventDefault();
        showWhatsappSetupNotice(customMsg);
      } else {
        link.setAttribute('href', liveUrl);
        link.setAttribute('target', '_blank');
        link.setAttribute('rel', 'noopener');
      }
    });
  });

  // Student / general enquiry form (Contact page)
  const enquiryForm = document.getElementById('enquiry-form');
  if (enquiryForm) {
    enquiryForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const status = document.getElementById('enquiry-status');
      const name = enquiryForm.elements['name'].value.trim();
      const phone = enquiryForm.elements['phone'].value.trim();
      const role = enquiryForm.elements['role'].value;
      const level = enquiryForm.elements['level'].value;
      const mode = enquiryForm.elements['mode'].value;
      const message = enquiryForm.elements['message'].value.trim();

      if (!name || !phone) {
        status.className = 'form-status is-visible is-error';
        status.textContent = 'Please enter your name and phone or WhatsApp number.';
        return;
      }

      const lines = [
        'Hello Pragati German Academy,',
        'Name: ' + name,
        'Phone / WhatsApp: ' + phone,
        'I am: ' + role,
        'Level: ' + level,
        'Study Mode: ' + mode
      ];
      if (message) {
        lines.push('Message: ' + message);
      }
      const composed = lines.join('\n');
      const url = buildWhatsappUrl(composed);

      status.className = 'form-status is-visible';
      status.innerHTML = '';

      const heading = document.createElement('strong');
      heading.textContent = url
        ? 'Your message is ready. Open WhatsApp below to send it.'
        : 'Message prepared below. Add your real number in js/main.js to open WhatsApp directly.';
      status.appendChild(heading);

      const pre = document.createElement('pre');
      pre.textContent = composed;
      status.appendChild(pre);

      if (url) {
        const sendLink = document.createElement('a');
        sendLink.href = url;
        sendLink.target = '_blank';
        sendLink.rel = 'noopener';
        sendLink.className = 'btn btn-yellow btn-sm';
        sendLink.textContent = 'Open WhatsApp to Send';
        status.appendChild(sendLink);
      } else {
        const note = document.createElement('p');
        note.style.margin = '0';
        note.textContent = 'Placeholder active: replace [WhatsApp Number] in js/main.js so this button opens wa.me directly.';
        status.appendChild(note);
      }
    });
  }

  // Employer callback form (For Employers page)
  const employerForm = document.getElementById('employer-form');
  if (employerForm) {
    employerForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const status = document.getElementById('employer-status');
      const org = employerForm.elements['org'].value.trim();
      const contact = employerForm.elements['contact'].value.trim();
      const email = employerForm.elements['email'].value.trim();
      const phone = employerForm.elements['phone'].value.trim();
      const area = employerForm.elements['area'].value;
      const notes = employerForm.elements['notes'].value.trim();

      if (!org || !contact || !email) {
        status.className = 'form-status is-visible is-error';
        status.textContent = 'Please fill in your organisation name, contact person, and email address.';
        return;
      }

      const lines = [
        'Employer Callback Request — Pragati German Academy',
        'Organisation: ' + org,
        'Contact Person: ' + contact,
        'Email: ' + email,
        'Phone / WhatsApp: ' + (phone || 'Not provided'),
        'Area: ' + area
      ];
      if (notes) {
        lines.push('Requirements: ' + notes);
      }
      const composed = lines.join('\n');
      const url = buildWhatsappUrl(composed);

      status.className = 'form-status is-visible';
      status.innerHTML = '';

      const heading = document.createElement('strong');
      heading.textContent = 'Callback request prepared.';
      status.appendChild(heading);

      const copy = document.createElement('p');
      copy.style.margin = '6px 0 0 0';
      copy.textContent = url
        ? 'You can send this request to us directly on WhatsApp using the button below.'
        : 'Connect a form handler or email, or set [WhatsApp Number] in js/main.js so this button sends directly on WhatsApp.';
      status.appendChild(copy);

      const pre = document.createElement('pre');
      pre.textContent = composed;
      status.appendChild(pre);

      if (url) {
        const sendLink = document.createElement('a');
        sendLink.href = url;
        sendLink.target = '_blank';
        sendLink.rel = 'noopener';
        sendLink.className = 'btn btn-yellow btn-sm';
        sendLink.textContent = 'Send Request on WhatsApp';
        status.appendChild(sendLink);
      }
    });
  }
});
