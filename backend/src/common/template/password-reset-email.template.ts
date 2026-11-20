export interface PasswordResetEmailTemplateInput {
  firstName: string;
  otp: string;
  resetLink: string;
  expiryMinutes: number;
  logoUrl: string;
  sentAtIso?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildPasswordResetEmailHtml(
  input: PasswordResetEmailTemplateInput,
): string {
  const safeFirstName = escapeHtml(input.firstName);
  const safeOtp = escapeHtml(input.otp);
  const safeResetLink = escapeHtml(input.resetLink);
  const safeLogoUrl = escapeHtml(input.logoUrl);
  const safeSentAt = escapeHtml(input.sentAtIso ?? new Date().toISOString());

  return `
    <!doctype html>
    <html lang="ar" dir="rtl">
      <body style="font-family: 'Cairo', Tahoma, Arial, sans-serif; background-color: #f8fafc; padding: 24px; color: #1f2937; direction: rtl; text-align: right;">
        <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px;">
          <div style="text-align: center; margin-top: 0; margin-bottom: 24px;">
            <img
              src="${safeLogoUrl}"
              alt="Elevate"
              height="32"
              style="display: block; margin: 0 auto; height: 32px; width: auto; color: #4461F2; font-size: 22px; font-weight: 800;"
            />
          </div>
          <p style="font-size: 16px; font-weight: bold;">مرحباً ${safeFirstName}،</p>
          <p style="font-size: 14px; line-height: 1.6; color: #475569;">
            تلقينا طلباً لإعادة تعيين كلمة المرور الخاصة بحسابك. استخدم رمز التحقق التالي لإكمال العملية:
          </p>
          <div style="text-align: center; margin: 24px 0; padding: 16px; background-color: #f0f4fc; border: 1px dashed #4461F2; border-radius: 12px;">
            <span style="display: inline-block; font-size: 28px; font-weight: 800; letter-spacing: 8px; color: #4461F2; direction: ltr;">
              ${safeOtp}
            </span>
          </div>
          <div style="text-align: center; margin: 24px 0;">
            <a
              href="${safeResetLink}"
              style="display: inline-block; background-color: #4461F2; color: #ffffff; text-decoration: none; padding: 12px 28px; border-radius: 10px; font-weight: bold; font-size: 15px;"
            >
              إعادة تعيين كلمة المرور
            </a>
          </div>
          <p style="font-size: 13px; color: #64748b; line-height: 1.6;">
            هذا الرمز صالح لمدة <strong>${input.expiryMinutes} دقيقة</strong> ويُستخدم لمرة واحدة فقط. إذا لم تطلب استعادة كلمة المرور، يرجى تجاهل هذه الرسالة.
          </p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 0;">
            Elevate &bull; <span style="direction: ltr; unicode-bidi: embed;">${safeSentAt}</span>
          </p>
        </div>
      </body>
    </html>
  `;
}
