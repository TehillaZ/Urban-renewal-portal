// HTML emails. Inline styles and tables only — email clients ignore <style> blocks and most modern CSS.
// Colors follow the portal (near-black + gold); the body stays light for readability in any mail app.

function layout(title: string, body: string) {
  return `<!doctype html>
<html lang="he" dir="rtl">
<body style="margin:0;padding:0;background:#f4f1ea;font-family:Arial,Helvetica,sans-serif;color:#1b2433">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ea;padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:14px;overflow:hidden">
        <tr><td style="background:#0a0a0f;padding:20px 28px;color:#c9a962;font-size:18px;font-weight:bold;text-align:right">Renewal · פינוי-בינוי</td></tr>
        <tr><td style="padding:28px;text-align:right;direction:rtl">
          <h1 style="margin:0 0 16px;font-size:22px">${title}</h1>
          ${body}
        </td></tr>
      </table>
      <p style="margin:16px 0 0;color:#8a8f99;font-size:12px">Powered by Renewal Platform</p>
    </td></tr>
  </table>
</body>
</html>`;
}

export function loginCodeEmail({ code, link }: { code: string; link: string }) {
  return {
    subject: `קוד הכניסה שלך: ${code}`,
    html: layout(
      "כניסה לפורטל הדיירים",
      `<p style="margin:0 0 20px;font-size:15px;line-height:1.6">הזינו את הקוד הבא במסך הכניסה:</p>
          <p style="margin:0 0 24px;text-align:center"><span dir="ltr" style="display:inline-block;background:#f4f1ea;border-radius:10px;padding:14px 24px;font-size:32px;font-weight:bold;letter-spacing:8px;color:#1b2433">${code}</span></p>
          <p style="margin:0 0 24px;text-align:center"><a href="${link}" style="display:inline-block;background:#c9a962;color:#1b2433;text-decoration:none;font-weight:bold;border-radius:10px;padding:12px 28px">או לחצו כאן כדי להיכנס</a></p>
          <p style="margin:0;color:#8a8f99;font-size:13px;line-height:1.6">הקוד תקף לזמן קצר ולשימוש אחד. אם לא ביקשתם להיכנס, אפשר להתעלם מהמייל.</p>`,
    ),
  };
}
