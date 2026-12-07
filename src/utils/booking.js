/**
 * Shared booking helpers for Resend email (/api/appointment) and WhatsApp Business handoff.
 */

export const WHATSAPP_NUMBER = (import.meta.env.VITE_WHATSAPP_NUMBER || '14169776565').replace(/\D/g, '');
export const MAX_UPLOAD_FILES = 4;
export const MAX_TOTAL_FILE_BYTES = 2_500_000; // 2.5 MB binary limit

export function buildWhatsAppLink({
  name,
  contact,
  preferredDate,
  preferredTime,
  serviceType,
  quoteSummary,
  objectType,
  note,
  fileNames = []
}) {
  const lines = [
    'Hello Right Time Inc. (Union Station),',
    serviceType ? `I would like to book / inquire about ${serviceType}:` : 'I would like to book an appointment:'
  ];

  if (quoteSummary) lines.push(`• Estimate: ${quoteSummary}`);
  if (objectType) lines.push(`• Object Type: ${objectType}`);
  if (note) lines.push(`• Details: ${note}`);
  lines.push(`• Name: ${name || 'Guest'}`);
  if (contact) lines.push(`• Contact: ${contact}`);
  if (preferredDate) {
    lines.push(`• Preferred Date: ${preferredDate}${preferredTime ? ` (${preferredTime})` : ''}`);
  } else if (preferredTime) {
    lines.push(`• Preferred Window: ${preferredTime}`);
  }
  if (fileNames.length > 0) {
    lines.push(`• Files to attach in chat: ${fileNames.join(', ')}`);
  }

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',').pop() : result;
      resolve({ filename: file.name, content: base64 });
    };
    reader.onerror = () => reject(new Error(`Unable to read file "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

export async function submitAppointmentRequest(payload) {
  const res = await fetch('/api/appointment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Could not submit via email right now.');
  }
  return data;
}
