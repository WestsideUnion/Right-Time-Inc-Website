/**
 * Vercel Serverless Function: POST /api/appointment
 * Sends atelier appointment, bespoke engraving, and custom watch requests via Resend.
 */

const MAX_ATTACHMENTS = 4;
const MAX_TOTAL_BASE64_BYTES = 3_600_000; // ~2.7 MB binary, safely under Vercel 4.5 MB payload limit

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeAttachments(rawAttachments) {
  if (!Array.isArray(rawAttachments) || rawAttachments.length === 0) return [];
  const valid = [];
  let totalBytes = 0;

  for (const item of rawAttachments.slice(0, MAX_ATTACHMENTS)) {
    const filename = String(item?.filename || '')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 120);
    let content = String(item?.content || '').trim();
    if (content.includes(',')) {
      content = content.split(',').pop() || '';
    }
    if (!filename || !content) continue;
    totalBytes += content.length;
    if (totalBytes > MAX_TOTAL_BASE64_BYTES) {
      throw new Error('Attached files exceed the 2.5 MB total upload limit. Please attach smaller files or send via WhatsApp.');
    }
    valid.push({ filename, content });
  }
  return valid;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }

  const name = (body?.name || '').trim().slice(0, 120);
  const contact = (body?.contact || '').trim().slice(0, 160);
  const preferredDate = (body?.preferredDate || '').trim().slice(0, 40);
  const preferredTime = (body?.preferredTime || '').trim().slice(0, 60);
  const serviceType = (body?.serviceType || '').trim().slice(0, 120);
  const quoteSummary = (body?.quoteSummary || '').trim().slice(0, 300);
  const objectType = (body?.objectType || '').trim().slice(0, 160);
  const note = (body?.note || '').trim().slice(0, 1000);

  if (!name || !contact || !note) {
    return res.status(400).json({
      error: 'Please provide your name, email or phone, and service inquiry.'
    });
  }

  let attachments = [];
  try {
    attachments = sanitizeAttachments(body?.attachments);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.BOOKING_TO_EMAIL || 'info@righttimeinc.com';
  const fromEmail = process.env.BOOKING_FROM_EMAIL || 'Right Time Inc. <onboarding@resend.dev>';

  if (!apiKey) {
    return res.status(503).json({
      error: 'Email booking is not configured yet (missing RESEND_API_KEY).'
    });
  }

  const scheduleLine = preferredDate
    ? `${preferredDate}${preferredTime ? ` · ${preferredTime}` : ''}`
    : preferredTime || 'Flexible / Walk-in';

  const headingLabel = serviceType || 'New Atelier Appointment Request';
  const subjectPrefix = serviceType ? serviceType : 'Atelier Booking';

  const optionalRows = [
    quoteSummary
      ? `<tr>
          <td style="padding: 8px 0; color: #5A5F69; vertical-align: top;">Quote Estimate</td>
          <td style="padding: 8px 0; font-weight: 500;">${escapeHtml(quoteSummary)}</td>
        </tr>`
      : '',
    objectType
      ? `<tr>
          <td style="padding: 8px 0; color: #5A5F69; vertical-align: top;">Object Type</td>
          <td style="padding: 8px 0;">${escapeHtml(objectType)}</td>
        </tr>`
      : '',
    attachments.length > 0
      ? `<tr>
          <td style="padding: 8px 0; color: #5A5F69; vertical-align: top;">Attached Files</td>
          <td style="padding: 8px 0;">${attachments.map((a) => escapeHtml(a.filename)).join(', ')}</td>
        </tr>`
      : ''
  ].join('');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #121316; max-width: 580px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 16px;">
      <p style="font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #5A5F69; margin: 0 0 8px;">Right Time Inc. · Union Station</p>
      <h2 style="font-weight: 500; margin: 0 0 20px;">${escapeHtml(headingLabel)}</h2>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr>
          <td style="padding: 8px 0; color: #5A5F69; width: 150px;">Client Name</td>
          <td style="padding: 8px 0; font-weight: 500;">${escapeHtml(name)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #5A5F69;">Email / Phone</td>
          <td style="padding: 8px 0;">${escapeHtml(contact)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #5A5F69;">Preferred Schedule</td>
          <td style="padding: 8px 0;">${escapeHtml(scheduleLine)}</td>
        </tr>
        ${optionalRows}
        <tr>
          <td style="padding: 8px 0; color: #5A5F69; vertical-align: top;">Inquiry / Details</td>
          <td style="padding: 8px 0; white-space: pre-line;">${escapeHtml(note)}</td>
        </tr>
      </table>
      <p style="font-size: 12px; color: #5A5F69; margin: 20px 0 0; border-top: 1px solid #e5e7eb; padding-top: 12px;">
        Right Time Inc. · 65 Front Street West, Union Station Concourse, Toronto
      </p>
    </div>
  `;

  try {
    const emailPayload = {
      from: fromEmail,
      to: [toEmail],
      subject: `${subjectPrefix}: ${note.slice(0, 60)} — ${name}`,
      html,
      ...(contact.includes('@') ? { reply_to: contact } : {}),
      ...(attachments.length > 0 ? { attachments } : {})
    };

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(emailPayload)
    });

    if (!resendRes.ok) {
      const errBody = await resendRes.text();
      console.error('Resend API error:', resendRes.status, errBody);
      return res.status(502).json({
        error: 'Unable to deliver email request right now.'
      });
    }

    return res.status(200).json({
      ok: true,
      message: 'Confirmed — our Union Station watchmaker has received your request.'
    });
  } catch (err) {
    console.error('Appointment handler failed:', err);
    return res.status(500).json({
      error: 'Unexpected server error while sending request.'
    });
  }
}
