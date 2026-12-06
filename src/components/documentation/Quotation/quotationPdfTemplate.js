import { DEXTOR_LOGO_DATA_URI } from '@/constants/dextorLogoDataUri';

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
  if (val === null || val === undefined || val === '') return '0 /-';
  const str = String(val).trim();
  const num = Number(str);
  if (!Number.isNaN(num) && str !== '') {
    return `${num.toLocaleString('en-IN')} /-`;
  }
  return esc(str);
};

const formatDateLong = (dateValue) => {
  const d = dateValue ? new Date(dateValue) : new Date();
  if (Number.isNaN(d.getTime())) return '';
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
            ${idx + 1}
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
      <div style="font-size:15.5px; font-weight:700; color:#0B1018; margin-bottom:8px;">
        Notes
      </div>
      <table style="width:100%;">
        ${rows}
      </table>
    </div>
  `;
}

function renderTermsHtml(termsRaw) {
  if (!termsRaw || !termsRaw.trim()) return '';
  const rawLines = termsRaw.split(/\r?\n/).map((l) => l.trim());

  const items = [];
  let current = null;

  for (const line of rawLines) {
    if (!line) {
      // Blank line ends current block if it already has body text
      if (current && current.bodyLines.length > 0) {
        items.push(current);
        current = null;
      }
      continue;
    }

    const numberedMatch = line.match(/^(\d{1,2})[\.\):]\s*(.+)$/);
    const isColonHeading = !numberedMatch && /^[^:]{2,50}:\s*$/.test(line);

    if (numberedMatch) {
      if (current) items.push(current);
      const num = numberedMatch[1].padStart(2, '0');
      const rest = numberedMatch[2].trim();
      const colonIdx = rest.indexOf(':');
      if (colonIdx > 0 && colonIdx < 50) {
        const heading = rest.slice(0, colonIdx).trim();
        const afterColon = rest.slice(colonIdx + 1).trim();
        current = {
          num,
          heading,
          bodyLines: afterColon ? [afterColon] : [],
        };
      } else {
        current = {
          num,
          heading: rest,
          bodyLines: [],
        };
      }
    } else if (isColonHeading) {
      if (current) items.push(current);
      current = {
        num: String(items.length + 1).padStart(2, '0'),
        heading: line.replace(/:\s*$/, '').trim(),
        bodyLines: [],
      };
    } else if (current) {
      current.bodyLines.push(line);
    } else {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 0 && colonIdx < 50) {
        current = {
          num: String(items.length + 1).padStart(2, '0'),
          heading: line.slice(0, colonIdx).trim(),
          bodyLines: line.slice(colonIdx + 1).trim() ? [line.slice(colonIdx + 1).trim()] : [],
        };
      } else {
        current = {
          num: String(items.length + 1).padStart(2, '0'),
          heading: '',
          bodyLines: [line],
        };
      }
    }
  }

  if (current) items.push(current);

  if (items.length === 0) return '';

  return items
    .map((item, idx) => {
      const numStr = item.num || String(idx + 1).padStart(2, '0');
      const bodyText = item.bodyLines.map(esc).join('<br />');

      return `
        <div style="margin-bottom:12px; page-break-inside:avoid;">
          ${item.heading
          ? `<div style="font-size:13px; font-weight:700; color:#111827; margin-bottom:3px;">
                  <span style="color:#0EA5E9; margin-right:6px;">${esc(numStr)}</span>${esc(item.heading)}
                </div>
                ${bodyText
            ? `<div style="font-size:12px; line-height:1.58; color:#4B5563; word-break:break-word;">${bodyText}</div>`
            : ''
          }`
          : `<div style="font-size:12px; line-height:1.6; color:#4B5563; word-break:break-word;">
                  <span style="color:#0EA5E9; font-weight:700; margin-right:6px;">${esc(numStr)}</span>${bodyText}
                </div>`
        }
        </div>
      `;
    })
    .join('');
}

export function buildQuotationHtml(quotation) {
  const qNum = esc(quotation.quotationNumber || 'DM-01');
  const issueDate = esc(formatDateLong(quotation.createdAt || new Date()));
  const title = esc(quotation.title || 'Project Proposal');
  const serviceName = esc(quotation.serviceName || '');

  const client = quotation.clientDetails || {};
  const orgName = esc(client.organizationName || '');
  const contactName = esc(client.clientName || '');
  const contactPhone = esc(client.clientPhone || '');
  const contactEmail = esc(client.clientEmail || '');

  const items = Array.isArray(quotation.items) ? quotation.items : [];
  const oneTimeItems = items.filter(
    (item) => (item.billing || 'One-Time').trim().toLowerCase() === 'one-time'
  );
  const recurringItems = items.filter(
    (item) => (item.billing || 'One-Time').trim().toLowerCase() !== 'one-time'
  );
  const totalAmount = oneTimeItems.reduce((sum, item) => {
    const num = Number(item.amount);
    return sum + (!Number.isNaN(num) ? num : 0);
  }, 0);

  const includeDeliverables = Boolean(quotation.includeDeliverables);
  const deliverables = Array.isArray(quotation.deliverables) ? quotation.deliverables : [];

  const sigs = quotation.signatures || {};
  const authName = esc((sigs.authorizedPerson?.name || '').trim());
  const coordName = esc((sigs.coordinator?.name || '').trim());
  const includeCoordinator =
    quotation.includeCoordinator !== undefined
      ? Boolean(quotation.includeCoordinator)
      : Boolean(coordName);

  const renderPricingRow = (item, numberIndex) => {
    const no = String(numberIndex).padStart(2, '0');
    const desc = esc(item.description || '').replace(/\n/g, '<br />');
    const billing = esc(item.billing || 'One-Time');
    return `
      <tr style="page-break-inside:avoid;">
        <td style="padding:13px 10px; border-bottom:1px solid #E5E7EB; font-size:13px; font-weight:700; color:#0EA5E9; vertical-align:top; width:44px;">
          ${no}
        </td>
        <td style="padding:13px 10px; border-bottom:1px solid #E5E7EB; vertical-align:top; word-break:break-word;">
          <div style="font-size:14px; font-weight:700; color:#111827; margin-bottom:4px;">
            ${esc(item.title)}
          </div>
          ${
            desc
              ? `<div style="font-size:12.5px; line-height:1.55; color:#64748B;">${desc}</div>`
              : ''
          }
        </td>
        <td style="padding:13px 10px; border-bottom:1px solid #E5E7EB; font-size:12.5px; color:#4B5563; vertical-align:top; white-space:nowrap; width:100px;">
          ${billing}
        </td>
        <td style="padding:13px 12px; border-bottom:1px solid #E5E7EB; font-size:14px; font-weight:700; color:#111827; text-align:right; vertical-align:top; white-space:nowrap; width:125px;">
          ${formatPriceInr(item.amount)}
        </td>
      </tr>
    `;
  };

  const oneTimeRowsHtml = oneTimeItems
    .map((item, idx) => renderPricingRow(item, idx + 1))
    .join('');

  const recurringRowsHtml = recurringItems
    .map((item, idx) => renderPricingRow(item, oneTimeItems.length + idx + 1))
    .join('');

  const scopeAndPricingHtml =
    oneTimeItems.length > 0
      ? `
      <div style="font-size:15.5px; font-weight:700; color:#0B1018; margin-bottom:10px;">
        Scope &amp; Pricing
      </div>
      <table style="margin-bottom:6px;">
        <thead>
          <tr style="background-color:#0B1018;">
            <th style="padding:11px 10px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:left; letter-spacing:0.8px; text-transform:uppercase; width:44px;">
              No.
            </th>
            <th style="padding:11px 10px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:left; letter-spacing:0.8px; text-transform:uppercase;">
              Service &amp; Description
            </th>
            <th style="padding:11px 10px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:left; letter-spacing:0.8px; text-transform:uppercase; width:100px;">
              Billing
            </th>
            <th style="padding:11px 12px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:right; letter-spacing:0.8px; text-transform:uppercase; width:125px;">
              Price (INR)
            </th>
          </tr>
        </thead>
        <tbody>
          ${oneTimeRowsHtml}
          <tr style="background-color:#F8FAFC; page-break-inside:avoid;">
            <td style="padding:13px 10px; border-top:1.5px solid #0EA5E9; border-bottom:1px solid #E5E7EB;"></td>
            <td colspan="2" style="padding:13px 10px; border-top:1.5px solid #0EA5E9; border-bottom:1px solid #E5E7EB; font-size:14.5px; font-weight:700; color:#0B1018;">
              Total Quotation Cost
            </td>
            <td style="padding:13px 12px; border-top:1.5px solid #0EA5E9; border-bottom:1px solid #E5E7EB; font-size:15.5px; font-weight:800; color:#0B1018; text-align:right; white-space:nowrap;">
              ${formatPriceInr(totalAmount)}
            </td>
          </tr>
        </tbody>
      </table>
    `
      : '';

  const recurringServicesHtml =
    recurringItems.length > 0
      ? `
      <div style="margin-top:${oneTimeItems.length > 0 ? '20px' : '0'}; page-break-inside:avoid;">
        <div style="font-size:15.5px; font-weight:700; color:#0B1018; margin-bottom:10px;">
          Recurring Services
        </div>
        <table style="margin-bottom:6px;">
          <thead>
            <tr style="background-color:#0B1018;">
              <th style="padding:11px 10px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:left; letter-spacing:0.8px; text-transform:uppercase; width:44px;">
                No.
              </th>
              <th style="padding:11px 10px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:left; letter-spacing:0.8px; text-transform:uppercase;">
                Service &amp; Description
              </th>
              <th style="padding:11px 10px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:left; letter-spacing:0.8px; text-transform:uppercase; width:100px;">
                Billing
              </th>
              <th style="padding:11px 12px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:right; letter-spacing:0.8px; text-transform:uppercase; width:125px;">
                Price (INR)
              </th>
            </tr>
          </thead>
          <tbody>
            ${recurringRowsHtml}
          </tbody>
        </table>
      </div>
    `
      : '';

  const deliverablesHtml =
    includeDeliverables && deliverables.length > 0
      ? `
      <div style="margin-top:20px; page-break-inside:avoid;">
        <div style="font-size:15.5px; font-weight:700; color:#0B1018; margin-bottom:10px;">
          Deliverables &amp; Description
        </div>
        <table style="margin-bottom:6px;">
          <thead>
            <tr style="background-color:#0B1018;">
              <th style="padding:11px 10px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:left; letter-spacing:0.8px; text-transform:uppercase; width:44px;">
                No.
              </th>
              <th style="padding:11px 10px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:left; letter-spacing:0.8px; text-transform:uppercase;">
                Deliverable &amp; Description
              </th>
            </tr>
          </thead>
          <tbody>
            ${deliverables
              .map((deliv, idx) => {
                const no = String(idx + 1).padStart(2, '0');
                const dDesc = esc(deliv.description || '').replace(/\n/g, '<br />');
                return `
                  <tr style="page-break-inside:avoid;">
                    <td style="padding:12px 10px; border-bottom:1px solid #E5E7EB; font-size:13px; font-weight:700; color:#0EA5E9; vertical-align:top; width:44px;">
                      ${no}
                    </td>
                    <td style="padding:12px 10px; border-bottom:1px solid #E5E7EB; vertical-align:top; word-break:break-word;">
                      <div style="font-size:14px; font-weight:700; color:#111827; margin-bottom:3px;">
                        ${esc(deliv.title)}
                      </div>
                      ${
                        dDesc
                          ? `<div style="font-size:12.5px; line-height:1.55; color:#64748B;">${dDesc}</div>`
                          : ''
                      }
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `
      : '';

  const notesHtml = renderNotesHtml(quotation.notes || '');
  const termsHtml = renderTermsHtml(quotation.terms || '');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Quotation ${qNum}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Dancing+Script:wght@600;700&display=swap');
    @page {
      size: A4;
      margin: 0mm 0mm 10mm 0mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #111827;
      background-color: #FFFFFF;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    table {
      border-collapse: collapse;
      width: 100%;
    }
    .page-shell {
      width: 100%;
    }
    .page-shell > thead {
      display: table-header-group;
    }
    .page-body {
      padding: 24px 34px 20px 34px;
    }
    .page-body-after-thead {
      padding: 4px 34px 20px 34px;
    }
    .page-footer {
      padding: 12px 34px 14px 34px;
      border-top: 1px solid #E5E7EB;
      margin-top: 20px;
    }
    .cursive-sign {
      font-family: 'Dancing Script', 'Brush Script MT', 'Segoe Script', 'Apple Chancery', cursive;
      font-size: 24px;
      font-weight: 700;
      color: #4B5563;
      line-height: 44px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  </style>
</head>
<body>
  <!-- SECTION 1: Scope, Pricing, Recurring, Deliverables & Notes (thead repeats on overflow pages) -->
  <div>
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
      <!-- Quotation Heading -->
      <table style="margin-bottom:16px;">
        <tr>
          <td style="vertical-align:top;">
            <div style="font-size:24px; font-weight:800; color:#0B1018; letter-spacing:0.3px;">
              QUOTATION
            </div>
            <div style="font-size:12px; color:#64748B; margin-top:3px;">
              ${title}${serviceName ? ` &bull; ${serviceName}` : ''}
            </div>
          </td>
          <td style="text-align:right; vertical-align:top;">
            <span style="display:inline-block; background-color:#F2F8FC; border:1px solid #BAE6FD; color:#0284C7; font-size:11.5px; font-weight:700; padding:5px 12px; border-radius:6px;">
              ${qNum}
            </span>
          </td>
        </tr>
      </table>

      <!-- Prepared For / Date / Valid For Strip -->
      <table style="background-color:#F2F8FC; border-left:3.5px solid #0EA5E9; margin-bottom:22px;">
        <tr>
          <td style="padding:14px 16px; width:48%; vertical-align:top;">
            <div style="font-size:9px; font-weight:700; letter-spacing:1px; color:#0EA5E9; text-transform:uppercase; margin-bottom:4px;">
              Prepared For
            </div>
            <div style="font-size:14px; font-weight:700; color:#0B1018; margin-bottom:3px;">
              ${orgName}
            </div>
            <div style="font-size:11px; color:#64748B; line-height:1.45;">
              ${contactName ? `${contactName} &bull; ` : ''}${contactPhone}
              ${contactEmail ? `<br />${contactEmail}` : ''}
            </div>
          </td>
          <td style="padding:14px 14px; width:30%; vertical-align:top;">
            <div style="font-size:9px; font-weight:700; letter-spacing:1px; color:#0EA5E9; text-transform:uppercase; margin-bottom:4px;">
              Date
            </div>
            <div style="font-size:12.5px; font-weight:600; color:#111827;">
              ${issueDate}
            </div>
          </td>
          <td style="padding:14px 16px; width:22%; vertical-align:top;">
            <div style="font-size:9px; font-weight:700; letter-spacing:1px; color:#0EA5E9; text-transform:uppercase; margin-bottom:4px;">
              Valid For
            </div>
            <div style="font-size:12.5px; font-weight:600; color:#111827;">
              10 days
            </div>
          </td>
        </tr>
      </table>

      ${scopeAndPricingHtml}

      ${recurringServicesHtml}

      ${deliverablesHtml}

      ${notesHtml}
          </td>
        </tr>
      </tbody>
    </table>

    <div class="page-footer">
      <table>
        <tr>
          <td style="font-size:10px; color:#94A3B8;">
            Dextor MediaTech &nbsp;|&nbsp; 8369966505 / 8591307204
          </td>
          <td style="font-size:10px; color:#94A3B8; text-align:right;">
            Page 1
          </td>
        </tr>
      </table>
    </div>
  </div>

  <!-- PAGE 2+: Terms & Signatures (thead repeats Dextor header on Page 2, 3, etc.) -->
  <div style="page-break-before:always;">
    <table class="page-shell">
      <thead>
        <tr>
          <td style="padding:0;">
            <table style="width:100%; background-color:#000000; margin:0;">
              <tr>
                <td style="padding:12px 34px; vertical-align:middle;">
                  <img src="${DEXTOR_LOGO_DATA_URI}" alt="Dextor MediaTech" style="height:34px; width:auto; display:block;" />
                </td>
                <td style="padding:12px 34px; font-size:11px; color:#CBD5E1; text-align:right; vertical-align:middle;">
                  Quotation for ${orgName} (${qNum})
                </td>
              </tr>
              <tr>
                <td colspan="2" style="height:3px; background-color:#0EA5E9; padding:0;"></td>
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
            <div style="font-size:19px; font-weight:800; color:#0B1018; margin-bottom:4px;">
              Terms &amp; Conditions
            </div>
            <div style="font-size:12px; color:#64748B; margin-bottom:18px;">
              Please read the following terms carefully. Approval of this quotation constitutes acceptance.
            </div>

            ${termsHtml || '<div style="font-size:12px; color:#64748B;">Standard agency terms apply.</div>'}

            <!-- 2-Column or 3-Column Signature Block -->
            <table style="margin-top:34px; page-break-inside:avoid;">
              <tr>
                <td style="width:${includeCoordinator ? '31%' : '46%'}; padding-right:14px; vertical-align:bottom; text-align:center;">
                  <div style="height:46px; border-bottom:1.2px solid #0B1018; margin-bottom:8px;">
                    ${authName ? `<div class="cursive-sign">${authName}</div>` : ''}
                  </div>
                  <div style="font-size:11.5px; font-weight:700; color:#0B1018;">
                    ${authName || 'Authorised Signatory'}
                  </div>
                  <div style="font-size:10px; color:#64748B; margin-top:2px;">
                    Authorised Person
                  </div>
                </td>

                ${
                  includeCoordinator
                    ? `<td style="width:31%; padding:0 6px; vertical-align:bottom; text-align:center;">
                        <div style="height:46px; border-bottom:1.2px solid #0B1018; margin-bottom:8px;">
                          ${coordName ? `<div class="cursive-sign">${coordName}</div>` : ''}
                        </div>
                        <div style="font-size:11.5px; font-weight:700; color:#0B1018;">
                          ${coordName || '&nbsp;'}
                        </div>
                        <div style="font-size:10px; color:#64748B; margin-top:2px;">
                          Co-ordinator
                        </div>
                      </td>`
                    : `<td style="width:8%;"></td>`
                }

                <td style="width:${includeCoordinator ? '31%' : '46%'}; padding-left:14px; vertical-align:bottom; text-align:center;">
                  <div style="height:46px; border-bottom:1.2px solid #0B1018; margin-bottom:8px;"></div>
                  <div style="font-size:11.5px; font-weight:700; color:#0B1018;">
                    &nbsp;
                  </div>
                  <div style="font-size:10px; color:#64748B; margin-top:2px;">
                    Client Approver
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </tbody>
    </table>

    <div class="page-footer">
      <table>
        <tr>
          <td style="font-size:10px; color:#94A3B8;">
            Dextor MediaTech &nbsp;|&nbsp; 8369966505 / 8591307204
          </td>
          <td style="font-size:10px; color:#94A3B8; text-align:right;">
            Dextor MediaTech
          </td>
        </tr>
      </table>
    </div>
  </div>
</body>
</html>`;
}
