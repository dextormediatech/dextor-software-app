import { DEXTOR_LOGO_DATA_URI } from '@/constants/dextorLogoDataUri';
import { QR_CODE_DATA_URI } from '@/constants/qrCodeDataUri';

const esc = (val) => {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const formatPriceInr = (val) => {
  const num = Number(val);
  if (!Number.isNaN(num)) {
    return `&#8377;${num.toLocaleString('en-IN')} /-`;
  }
  return esc(val || '0');
};

const formatDateLong = (dateValue) => {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

function renderNotesHtml(notesRaw) {
  if (!notesRaw || !notesRaw.trim()) return '';
  const lines = notesRaw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return '';

  const rows = lines
    .map((line, idx) => {
      const cleaned = line.replace(/^\d+[\.\)]\s*/, '');
      return `
        <tr>
          <td style="width:26px; padding:5px 0; font-size:13px; font-weight:700; color:#0EA5E9; vertical-align:top;">
            ${idx + 1}.
          </td>
          <td style="padding:5px 0; font-size:13px; line-height:1.6; color:#4B5563; word-break:break-word;">
            ${esc(cleaned)}
          </td>
        </tr>
      `;
    })
    .join('');

  return `
    <div style="margin-top:22px; page-break-inside:avoid;">
      <div style="font-size:15px; font-weight:700; color:#0B1018; margin-bottom:8px;">
        Notes
      </div>
      <table style="width:100%;">
        ${rows}
      </table>
    </div>
  `;
}

export function buildInvoiceHtml(invoice) {
  const invNum = esc(invoice.invoiceNumber || 'INV-01');
  const title = esc(invoice.title || 'Project Invoice');
  const qRef = invoice.quotationNumber ? esc(invoice.quotationNumber) : '';

  const cd = invoice.clientDetails || {};
  const orgName = esc(cd.organizationName || cd.clientName || 'Client');
  const contactName = esc(cd.clientName || '');
  const contactPhone = esc(cd.clientPhone || cd.phone || '');
  const contactEmail = esc(cd.clientEmail || cd.email || '');

  const issueDate = formatDateLong(invoice.createdAt || new Date());
  const dueDate = formatDateLong(invoice.dueDate);

  const items = Array.isArray(invoice.items) && invoice.items.length > 0
    ? invoice.items
    : [{ title: invoice.title || 'Services', description: '', amount: invoice.totalAmount || 0 }];

  const totalAmount = Number(invoice.totalAmount || 0);
  const paidAmount = Number(invoice.paidAmount || 0);
  const balanceAmount =
    invoice.balanceAmount !== undefined
      ? Number(invoice.balanceAmount)
      : Math.max(0, totalAmount - paidAmount);

  const statusColor =
    invoice.status === 'Paid'
      ? '#16A34A'
      : invoice.status === 'Partial'
      ? '#D97706'
      : '#DC2626';

  const itemRows = items
    .map(
      (item, idx) => `
      <tr style="border-bottom:1px solid #E5E7EB;">
        <td style="padding:12px 10px; font-size:12.5px; color:#64748B; vertical-align:top; width:36px;">
          ${idx + 1}
        </td>
        <td style="padding:12px 10px; vertical-align:top;">
          <div style="font-size:13px; font-weight:700; color:#0B1018;">
            ${esc(item.title || 'Service Item')}
          </div>
          ${
            item.description
              ? `<div style="font-size:11.5px; color:#64748B; margin-top:3px; line-height:1.45;">${esc(item.description)}</div>`
              : ''
          }
        </td>
        <td style="padding:12px 10px; font-size:13px; font-weight:700; color:#0B1018; text-align:right; vertical-align:top; white-space:nowrap;">
          ${formatPriceInr(item.amount)}
        </td>
      </tr>
    `
    )
    .join('');

  const notesHtml = renderNotesHtml(invoice.notes);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    @page {
      size: A4;
      margin: 0 0 18px 0;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      font-family: 'Helvetica Neue', Arial, sans-serif;
      color: #0B1018;
      background-color: #FFFFFF;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    table.page-shell {
      width: 100%;
      border-collapse: collapse;
    }
    table.page-shell > thead {
      display: table-header-group;
    }
    .page-body-after-thead {
      padding: 0 34px 10px 34px;
    }
    .page-footer {
      padding: 12px 34px 14px 34px;
      border-top: 1px solid #E5E7EB;
      margin-top: 24px;
    }
  </style>
</head>
<body>
  <table class="page-shell">
    <thead>
      <tr>
        <td style="padding:0;">
          <table style="width:100%; background-color:#000000; margin:0;">
            <tr>
              <td style="padding:16px 34px; vertical-align:middle; width:46%;">
                <img src="${DEXTOR_LOGO_DATA_URI}" alt="Dextor MediaTech" style="height:68px; width:auto; display:block;" />
              </td>
              <td style="padding:16px 34px; text-align:right; vertical-align:middle; width:54%;">
                <div style="font-size:13.5px; font-weight:700; color:#FFFFFF; margin-bottom:4px;">
                  Dextor MediaTech
                </div>
                <div style="font-size:10.5px; color:#CBD5E1; line-height:1.6;">
                  +91 83699 66505 &nbsp;|&nbsp; +91 85913 07204<br />
                  dextormediatech@gmail.com &bull; Dombivli, Thane - 421201
                </div>
              </td>
            </tr>
            <tr>
              <td colspan="2" style="height:3.5px; background-color:#0EA5E9; padding:0;"></td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="height:20px; background-color:#FFFFFF; padding:0;"></td>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="page-body-after-thead">
          <table style="margin-bottom:16px;">
            <tr>
              <td style="vertical-align:top;">
                <div style="font-size:24px; font-weight:800; color:#0B1018; letter-spacing:0.3px;">
                  INVOICE
                </div>
                <div style="font-size:12px; color:#64748B; margin-top:3px;">
                  ${title}${qRef ? ` &bull; Ref: ${qRef}` : ''}
                </div>
              </td>
              <td style="text-align:right; vertical-align:top;">
                <span style="display:inline-block; background-color:#F2F8FC; border:1px solid #BAE6FD; color:#0284C7; font-size:11.5px; font-weight:700; padding:5px 12px; border-radius:6px;">
                  ${invNum}
                </span>
                <div style="font-size:11px; font-weight:700; color:${statusColor}; margin-top:6px;">
                  STATUS: ${esc((invoice.status || 'Unpaid').toUpperCase())}
                </div>
              </td>
            </tr>
          </table>

          <table style="background-color:#F2F8FC; border-left:3.5px solid #0EA5E9; margin-bottom:22px;">
            <tr>
              <td style="padding:14px 16px; width:46%; vertical-align:top;">
                <div style="font-size:9px; font-weight:700; letter-spacing:1px; color:#0EA5E9; text-transform:uppercase; margin-bottom:4px;">
                  Billed To
                </div>
                <div style="font-size:14px; font-weight:700; color:#0B1018; margin-bottom:3px;">
                  ${orgName}
                </div>
                <div style="font-size:11px; color:#64748B; line-height:1.45;">
                  ${contactName ? `${contactName} &bull; ` : ''}${contactPhone}
                  ${contactEmail ? `<br />${contactEmail}` : ''}
                </div>
              </td>
              <td style="padding:14px 14px; width:27%; vertical-align:top;">
                <div style="font-size:9px; font-weight:700; letter-spacing:1px; color:#0EA5E9; text-transform:uppercase; margin-bottom:4px;">
                  Invoice Date
                </div>
                <div style="font-size:12.5px; font-weight:600; color:#111827;">
                  ${issueDate}
                </div>
              </td>
              <td style="padding:14px 16px; width:27%; vertical-align:top;">
                <div style="font-size:9px; font-weight:700; letter-spacing:1px; color:#0EA5E9; text-transform:uppercase; margin-bottom:4px;">
                  Due Date
                </div>
                <div style="font-size:12.5px; font-weight:700; color:#DC2626;">
                  ${dueDate}
                </div>
              </td>
            </tr>
          </table>

          <div style="font-size:15px; font-weight:700; color:#0B1018; margin-bottom:10px;">
            Scope &amp; Invoice Details
          </div>
          <table style="border:1px solid #E5E7EB; margin-bottom:16px;">
            <thead>
              <tr style="background-color:#0B1018;">
                <th style="padding:10px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:left; width:36px;">#</th>
                <th style="padding:10px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:left;">Description</th>
                <th style="padding:10px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${itemRows}
            </tbody>
          </table>

          <table style="margin-top:8px;">
            <tr>
              <td style="width:55%;"></td>
              <td style="width:45%;">
                <table style="background-color:#F8FAFC; border:1px solid #E2E8F0;">
                  <tr>
                    <td style="padding:9px 12px; font-size:12px; color:#475569; font-weight:600;">Invoice Total</td>
                    <td style="padding:9px 12px; font-size:13px; color:#0B1018; font-weight:700; text-align:right;">${formatPriceInr(totalAmount)}</td>
                  </tr>
                  <tr>
                    <td style="padding:9px 12px; font-size:12px; color:#475569; font-weight:600; border-top:1px solid #E2E8F0;">Paid Amount</td>
                    <td style="padding:9px 12px; font-size:13px; color:#16A34A; font-weight:700; text-align:right; border-top:1px solid #E2E8F0;">${formatPriceInr(paidAmount)}</td>
                  </tr>
                  <tr style="background-color:#0B1018;">
                    <td style="padding:10px 12px; font-size:12.5px; color:#FFFFFF; font-weight:700;">Balance Due</td>
                    <td style="padding:10px 12px; font-size:14px; color:#38BDF8; font-weight:800; text-align:right;">${formatPriceInr(balanceAmount)}</td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>

          <div style="margin-top:20px; border:1px solid #E2E8F0; border-radius:8px; background-color:#F8FAFC; padding:14px 16px; page-break-inside:avoid;">
            <table style="width:100%;">
              <tr>
                <td style="vertical-align:middle; padding-right:16px;">
                  <div style="font-size:13px; font-weight:700; color:#0B1018; text-transform:uppercase; letter-spacing:0.4px; margin-bottom:8px;">
                    Payment &amp; Bank Details
                  </div>
                  <table style="width:100%;">
                    <tr>
                      <td style="padding:3px 0; font-size:12px; color:#64748B; font-weight:600; width:115px;">NAME:</td>
                      <td style="padding:3px 0; font-size:12.5px; color:#0B1018; font-weight:700;">SAMEER HITESH MALDE</td>
                    </tr>
                    <tr>
                      <td style="padding:3px 0; font-size:12px; color:#64748B; font-weight:600;">ACCOUNT NO:</td>
                      <td style="padding:3px 0; font-size:12.5px; color:#0B1018; font-weight:700;">9549331330</td>
                    </tr>
                    <tr>
                      <td style="padding:3px 0; font-size:12px; color:#64748B; font-weight:600;">IFSC CODE:</td>
                      <td style="padding:3px 0; font-size:12.5px; color:#0B1018; font-weight:700;">KKBK0001416</td>
                    </tr>
                  </table>
                </td>
                <td style="width:120px; text-align:right; vertical-align:middle;">
                  <img
                    src="${QR_CODE_DATA_URI}"
                    alt="Payment QR Code"
                    style="width:108px; height:108px; object-fit:contain; border:1px solid #E2E8F0; border-radius:6px; background-color:#FFFFFF; padding:4px;"
                  />
                  <div style="font-size:10px; color:#64748B; text-align:center; margin-top:4px; font-weight:600;">
                    Scan to Pay
                  </div>
                </td>
              </tr>
            </table>
          </div>

          ${notesHtml}
        </td>
      </tr>
    </tbody>
  </table>

  <div class="page-footer">
    <table>
      <tr>
        <td style="font-size:10px; color:#94A3B8;">
          Dextor MediaTech &bull; Official Invoice (${invNum})
        </td>
        <td style="text-align:right; font-size:10px; color:#94A3B8;">
          Thank you for your business!
        </td>
      </tr>
    </table>
  </div>
</body>
</html>`;
}
