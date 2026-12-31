import { env } from '../config/env.js';

export async function sendPasswordResetOtpEmail({ toEmail, toName, otpCode }) {
  if (!env.hasBrevoConfig) {
    return { sent: false, reason: 'NOT_CONFIGURED' };
  }

  const safeName = String(toName || 'Customer')
    .replace(/[<>&"']/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[ch]));

  const htmlContent = `
    <div style="font-family: 'DM Sans', Arial, sans-serif; background:#f8f9fc; padding:32px 16px;">
      <div style="max-width:480px; margin:0 auto; background:#ffffff; border:1px solid #e5e7eb; border-radius:12px; padding:32px;">
        <h2 style="margin:0 0 8px; color:#7c3aed; font-size:22px;">Cartora</h2>
        <p style="margin:0 0 20px; color:#6b7280; font-size:13px;">Everyday Shopping, Simplified</p>
        <p style="margin:0 0 12px; color:#1f2937; font-size:15px;">Hello ${safeName},</p>
        <p style="margin:0 0 20px; color:#4b5563; font-size:14px; line-height:1.6;">
          We received a request to reset your Cartora account password. Use the 6-digit verification code below:
        </p>
        <div style="background:#f3eeff; border:1px solid #ddd6fe; border-radius:10px; padding:18px; text-align:center; margin:0 0 20px;">
          <span style="font-size:28px; font-weight:700; letter-spacing:8px; color:#6d28d9; font-family:monospace;">${otpCode}</span>
        </div>
        <p style="margin:0 0 8px; color:#4b5563; font-size:13px;">This code expires in <strong>10 minutes</strong> and can only be used once.</p>
        <p style="margin:0; color:#6b7280; font-size:12px; line-height:1.5;">
          If you did not request a password reset, you can safely ignore this email.
        </p>
      </div>
    </div>
  `;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': env.brevo.apiKey,
      },
      body: JSON.stringify({
        sender: {
          name: env.brevo.senderName,
          email: env.brevo.senderEmail,
        },
        to: [{ email: toEmail, name: toName || undefined }],
        subject: 'Cartora — Password Reset Verification Code',
        htmlContent,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) {
      return { sent: false, reason: 'PROVIDER_ERROR' };
    }
    return { sent: true };
  } catch {
    return { sent: false, reason: 'NETWORK_ERROR' };
  }
}
