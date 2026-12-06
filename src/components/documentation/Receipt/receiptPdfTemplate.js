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

export function buildReceiptHtml(receipt) {
  const recNum = esc(receipt.receiptNumber || 'REC-01');
  const invNum = receipt.invoiceNumber ? esc(receipt.invoiceNumber) : '';
  const cd = receipt.clientDetails || {};
  const orgName = esc(cd.organizationName || cd.clientName || 'Client');
  const contactName = esc(cd.clientName || '');
  const contactPhone = esc(cd.clientPhone || cd.phone || '');
  const contactEmail = esc(cd.clientEmail || cd.email || '');

  const payDate = formatDateLong(receipt.paymentDate || receipt.createdAt || new Date());
  const mode = esc(receipt.paymentMode || 'Cash');
  const amount = Number(receipt.paymentAmount || 0);

  const pp = receipt.partPayDetails || {};
  let modeDetailRows = '';

  if (receipt.paymentMode === 'UPI/Net Banking') {
    modeDetailRows = `
      <tr>
        <td style="padding:10px 12px; font-size:12.5px; color:#475569; border-top:1px solid #E5E7EB;">Transaction ID</td>
        <td style="padding:10px 12px; font-size:12.5px; font-weight:600; color:#0B1018; text-align:right; border-top:1px solid #E5E7EB;">${esc(receipt.transactionId || '—')}</td>
      </tr>
    `;
  } else if (receipt.paymentMode === 'Cheque') {
    modeDetailRows = `
      <tr>
        <td style="padding:10px 12px; font-size:12.5px; color:#475569; border-top:1px solid #E5E7EB;">Cheque Number</td>
        <td style="padding:10px 12px; font-size:12.5px; font-weight:600; color:#0B1018; text-align:right; border-top:1px solid #E5E7EB;">${esc(receipt.chequeNo || '—')}</td>
      </tr>
    `;
  } else if (receipt.paymentMode === 'Part-Pay') {
    const secMode = esc(pp.secondaryMode || 'UPI/Net Banking');
    const secRef =
      pp.secondaryMode === 'Cheque'
        ? `Cheque No: ${esc(pp.chequeNo || '—')}`
        : `Txn ID: ${esc(pp.transactionId || '—')}`;
    modeDetailRows = `
      <tr>
        <td style="padding:10px 12px; font-size:12.5px; color:#475569; border-top:1px solid #E5E7EB;">Cash Component</td>
        <td style="padding:10px 12px; font-size:12.5px; font-weight:600; color:#0B1018; text-align:right; border-top:1px solid #E5E7EB;">${formatPriceInr(pp.cashAmount || 0)}</td>
      </tr>
      <tr>
        <td style="padding:10px 12px; font-size:12.5px; color:#475569; border-top:1px solid #E5E7EB;">${secMode} Component (${secRef})</td>
        <td style="padding:10px 12px; font-size:12.5px; font-weight:600; color:#0B1018; text-align:right; border-top:1px solid #E5E7EB;">${formatPriceInr(pp.secondaryAmount || 0)}</td>
      </tr>
    `;
  }

  const hasInvoiceSummary = Boolean(receipt.invoiceId || invNum);
  const invoiceSummaryHtml = hasInvoiceSummary
    ? `
      <div style="font-size:14.5px; font-weight:700; color:#0B1018; margin:20px 0 10px 0;">
        Invoice Balance Summary (${invNum})
      </div>
      <table style="border:1px solid #E2E8F0; background-color:#F8FAFC;">
        <tr>
          <td style="padding:9px 12px; font-size:12.5px; color:#475569;">Invoice Total</td>
          <td style="padding:9px 12px; font-size:13px; font-weight:700; color:#0B1018; text-align:right;">${formatPriceInr(receipt.invoiceTotal || 0)}</td>
        </tr>
        <tr>
          <td style="padding:9px 12px; font-size:12.5px; color:#475569; border-top:1px solid #E2E8F0;">Previously Paid</td>
          <td style="padding:9px 12px; font-size:13px; font-weight:600; color:#475569; text-align:right; border-top:1px solid #E2E8F0;">${formatPriceInr(receipt.previousPaid || 0)}</td>
        </tr>
        <tr>
          <td style="padding:9px 12px; font-size:12.5px; color:#15803D; font-weight:600; border-top:1px solid #E2E8F0;">Paid via This Receipt</td>
          <td style="padding:9px 12px; font-size:13px; font-weight:700; color:#15803D; text-align:right; border-top:1px solid #E2E8F0;">${formatPriceInr(amount)}</td>
        </tr>
        <tr style="background-color:#0B1018;">
          <td style="padding:10px 12px; font-size:12.5px; color:#FFFFFF; font-weight:700;">Balance Remaining</td>
          <td style="padding:10px 12px; font-size:14px; color:#38BDF8; font-weight:800; text-align:right;">${formatPriceInr(receipt.balanceAmount || 0)}</td>
        </tr>
      </table>
    `
    : '';

  const notesHtml =
    receipt.notes && receipt.notes.trim()
      ? `
      <div style="margin-top:20px;">
        <div style="font-size:14px; font-weight:700; color:#0B1018; margin-bottom:6px;">Notes</div>
        <div style="font-size:12.5px; color:#4B5563; line-height:1.6;">${esc(receipt.notes)}</div>
      </div>
    `
      : '';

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
    table { width: 100%; border-collapse: collapse; }
    table.page-shell { width: 100%; border-collapse: collapse; }
    table.page-shell > thead { display: table-header-group; }
    .page-body-after-thead { padding: 0 34px 10px 34px; }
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
                  PAYMENT RECEIPT
                </div>
                <div style="font-size:12px; color:#64748B; margin-top:3px;">
                  ${invNum ? `Against Invoice: ${invNum}` : 'Direct Payment Receipt'}
                </div>
              </td>
              <td style="text-align:right; vertical-align:top;">
                <span style="display:inline-block; background-color:#DCFCE7; border:1px solid #86EFAC; color:#15803D; font-size:11.5px; font-weight:700; padding:5px 12px; border-radius:6px;">
                  ${recNum}
                </span>
              </td>
            </tr>
          </table>

          <table style="background-color:#F2F8FC; border-left:3.5px solid #0EA5E9; margin-bottom:22px;">
            <tr>
              <td style="padding:14px 16px; width:46%; vertical-align:top;">
                <div style="font-size:9px; font-weight:700; letter-spacing:1px; color:#0EA5E9; text-transform:uppercase; margin-bottom:4px;">
                  Received From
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
                  Payment Date
                </div>
                <div style="font-size:12.5px; font-weight:600; color:#111827;">
                  ${payDate}
                </div>
              </td>
              <td style="padding:14px 16px; width:27%; vertical-align:top;">
                <div style="font-size:9px; font-weight:700; letter-spacing:1px; color:#0EA5E9; text-transform:uppercase; margin-bottom:4px;">
                  Payment Mode
                </div>
                <div style="font-size:12.5px; font-weight:700; color:#0B1018;">
                  ${mode}
                </div>
              </td>
            </tr>
          </table>

          <div style="font-size:15px; font-weight:700; color:#0B1018; margin-bottom:10px;">
            Payment Details
          </div>
          <table style="border:1px solid #E5E7EB;">
            <tr style="background-color:#0B1018;">
              <th style="padding:10px 12px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:left;">Particulars</th>
              <th style="padding:10px 12px; font-size:11px; font-weight:700; color:#FFFFFF; text-align:right;">Details / Amount</th>
            </tr>
            <tr>
              <td style="padding:11px 12px; font-size:13px; color:#0B1018; font-weight:600;">Payment Mode</td>
              <td style="padding:11px 12px; font-size:13px; color:#0B1018; font-weight:700; text-align:right;">${mode}</td>
            </tr>
            ${modeDetailRows}
            <tr style="background-color:#F0FDF4; border-top:1.5px solid #86EFAC;">
              <td style="padding:12px; font-size:13.5px; font-weight:700; color:#15803D;">Total Amount Received</td>
              <td style="padding:12px; font-size:16px; font-weight:800; color:#15803D; text-align:right;">${formatPriceInr(amount)}</td>
            </tr>
          </table>

          ${invoiceSummaryHtml}
          ${notesHtml}
        </td>
      </tr>
    </tbody>
  </table>

  <div class="page-footer">
    <table>
      <tr>
        <td style="font-size:10px; color:#94A3B8;">
          Dextor MediaTech &bull; Payment Receipt (${recNum})
        </td>
        <td style="text-align:right; font-size:10px; color:#94A3B8;">
          This is a computer-generated receipt.
        </td>
      </tr>
    </table>
  </div>
</body>
</html>`;
}
