import { formatDen, formatQty } from './format';
import type { NotifiableRequest } from './types-mail';

export type Message = { subject: string; text: string; html: string };

function escape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function lines(request: NotifiableRequest): string[] {
  return request.items.map(
    (i) =>
      `${i.productName} — ${formatQty(i.quantity, i.unit)} × ${formatDen(i.unitPrice)} ден = ${formatDen(i.unitPrice * i.quantity)} ден`
  );
}

function table(request: NotifiableRequest): string {
  const rows = request.items
    .map(
      (i) => `<tr>
        <td style="padding:6px 10px;border-bottom:1px solid #eee">${escape(i.productName)}</td>
        <td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">${escape(formatQty(i.quantity, i.unit))}</td>
        <td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">${formatDen(i.unitPrice)} ден</td>
        <td style="padding:6px 10px;border-bottom:1px solid #eee;text-align:right;white-space:nowrap">${formatDen(i.unitPrice * i.quantity)} ден</td>
      </tr>`
    )
    .join('');
  return `<table style="border-collapse:collapse;width:100%;font-size:14px">
      <thead><tr>
        <th style="text-align:left;padding:6px 10px;border-bottom:2px solid #ddd">Производ</th>
        <th style="text-align:right;padding:6px 10px;border-bottom:2px solid #ddd">Количина</th>
        <th style="text-align:right;padding:6px 10px;border-bottom:2px solid #ddd">Цена</th>
        <th style="text-align:right;padding:6px 10px;border-bottom:2px solid #ddd">Износ</th>
      </tr></thead>
      <tbody>${rows}</tbody>
      <tfoot><tr>
        <td colspan="3" style="padding:8px 10px;text-align:right;font-weight:bold">Вкупно</td>
        <td style="padding:8px 10px;text-align:right;font-weight:bold;white-space:nowrap">${formatDen(request.total)} ден</td>
      </tr></tfoot>
    </table>`;
}

// A link an email client will render as something to press. Inline styles only, and a plain anchor
// rather than anything clever: Gmail, Outlook and Apple Mail each strip a different half of a
// stylesheet, and a button that fails to draw must still read as a link.
function button(label: string, href: string): string {
  return `<p style="margin:20px 0 0">
      <a href="${escape(href)}" style="display:inline-block;background:#15803d;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;font-size:14px;font-weight:600">${escape(label)}</a>
    </p>`;
}

function wrap(
  heading: string,
  intro: string,
  request: NotifiableRequest,
  outro: string,
  action?: { label: string; href: string }
): string {
  return `<div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#111;max-width:640px">
      <h2 style="margin:0 0 4px">${escape(heading)}</h2>
      <p style="margin:0 0 16px;color:#555">${escape(intro)}</p>
      ${table(request)}
      ${request.note ? `<p style="margin:16px 0 0"><strong>Забелешка:</strong> ${escape(request.note)}</p>` : ''}
      ${action ? button(action.label, action.href) : ''}
      <p style="margin:16px 0 0;font-size:13px;color:#555">${escape(outro)}</p>
    </div>`;
}

// What the customer gets: the same list they just submitted, so they have it in writing, and a
// plain reminder that nothing has been charged and nothing is reserved until the shop answers.
export function customerConfirmation(request: NotifiableRequest): Message {
  const intro = `Барање ${request.reference} од ${request.createdAt}`;
  const outro =
    'Ова е потврда дека барањето е примено, не е нарачка и не е наплатено. Ќе ве контактираме откако ќе ги провериме количините. Плаќањето и преземањето се во продавница.';
  return {
    subject: `Барање ${request.reference} е примено`,
    text: [
      `Здраво ${request.customerName},`,
      '',
      `Го примивме вашето барање ${request.reference} (${request.createdAt}).`,
      '',
      ...lines(request),
      '',
      `Вкупно: ${formatDen(request.total)} ден`,
      ...(request.note ? ['', `Забелешка: ${request.note}`] : []),
      '',
      outro
    ].join('\n'),
    html: wrap(`Здраво ${request.customerName},`, intro, request, outro)
  };
}

// What the shop gets: who asked, how to reach them, and what for. The phone number is the point —
// staff answer by calling, long before anybody logs into the admin panel.
export function staffNotice(request: NotifiableRequest, baseUrl: string): Message {
  const intro = `${request.customerName} · ${request.customerPhone}${request.customerEmail ? ` · ${request.customerEmail}` : ''}`;
  // Absolute, because a relative path in an email resolves against the mail client and goes nowhere.
  const href = `${baseUrl.replace(/\/+$/, '')}/admin/baranja/${request.id}`;
  const outro = 'Барањето чека преглед во админ панелот.';
  return {
    subject: `Ново барање ${request.reference} — ${request.customerName}`,
    text: [
      `Ново барање ${request.reference} (${request.createdAt})`,
      '',
      `Клиент: ${request.customerName}`,
      `Телефон: ${request.customerPhone}`,
      ...(request.customerEmail ? [`Е-пошта: ${request.customerEmail}`] : []),
      '',
      ...lines(request),
      '',
      `Вкупно: ${formatDen(request.total)} ден`,
      ...(request.note ? ['', `Забелешка: ${request.note}`] : []),
      '',
      outro,
      href
    ].join('\n'),
    html: wrap(`Ново барање ${request.reference}`, intro, request, outro, {
      label: 'Види го барањето',
      href
    })
  };
}
