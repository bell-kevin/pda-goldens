// Turns the application form into an email that the visitor sends from their
// own email app. Nothing is sent or stored by this page.

export const TO = 'pdagoldens@gmail.com';

export function letter(form) {
  const get = (key) => String(form[key] ?? '').replace(/\r\n?/g, '\n').trim();
  const name = `${get('first')} ${get('last')}`.trim();
  const lines = [
    `Name: ${name}`,
    `Email: ${get('email')}`,
    `Phone: ${get('phone') || 'Not given'}`,
    `Address: ${get('address').replace(/\s*\n\s*/g, ', ') || 'Not given'}`,
    `Gender of puppy: ${get('gender')}`,
    `I plan on having this dog for: ${get('plan') || 'Not given'}`,
    '',
    'My current living situation and the animals in my home:',
    get('home') || 'Not given',
  ];
  return { subject: `Puppy application from ${name}`, body: lines.join('\n') };
}

export function mailto({ subject, body }) {
  const text = body.replace(/\n/g, '\r\n');
  return `mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
}

if (typeof document !== 'undefined') {
  const form = document.querySelector('#application');
  const done = document.querySelector('#ready');
  const again = document.querySelector('#open-again');
  const copy = document.querySelector('#copy');
  const text = document.querySelector('#letter');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const mail = letter(Object.fromEntries(new FormData(form)));
    const link = mailto(mail);
    text.value = mail.body;
    again.href = link;
    copy.textContent = 'Copy the application';
    done.hidden = false;
    done.querySelector('h2').focus();
    location.href = link;
  });

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text.value);
    } catch {
      text.select();
      document.execCommand('copy');
    }
    copy.textContent = 'Copied';
  });
}
