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

// ---------- Project emails (lib/email/notify.ts) ----------

/** Names and titles come from user input — never put them into the HTML unescaped. */
function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

function paragraph(text: string) {
  return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">${text}</p>`;
}

function button(link: string, label: string) {
  return `<p style="margin:8px 0 24px;text-align:center"><a href="${link}" style="display:inline-block;background:#c9a962;color:#1b2433;text-decoration:none;font-weight:bold;border-radius:10px;padding:12px 28px">${label}</a></p>`;
}

const loginHint = `<p style="margin:0;color:#8a8f99;font-size:13px;line-height:1.6">הכניסה לפורטל היא עם כתובת המייל הזו — נשלח אליכם קוד כניסה חד-פעמי.</p>`;

type ProjectEmailContext = { companyName: string; projectName: string; link: string };

export function inviteEmail({ residentName, companyName, projectName, link }: ProjectEmailContext & { residentName: string }) {
  return {
    subject: `הוזמנתם לפורטל הדיירים של ${projectName}`,
    html: layout(
      `שלום ${escapeHtml(residentName)},`,
      `${paragraph(`${escapeHtml(companyName)} הזמינה אתכם לפורטל הדיירים של פרויקט <strong>${escapeHtml(projectName)}</strong>.`)}
          ${paragraph("בפורטל תוכלו לראות את הדירה העתידית שלכם, לקרוא את מסמכי הפרויקט, לעקוב אחרי ההתקדמות ולחתום על ההסכם.")}
          ${button(link, "כניסה לפורטל")}
          ${loginHint}`,
    ),
  };
}

export function projectUpdateEmail({ residentName, projectName, stage, link }: ProjectEmailContext & { residentName: string; stage: string }) {
  return {
    subject: `עדכון בפרויקט ${projectName}: שלב ${stage}`,
    html: layout(
      `שלום ${escapeHtml(residentName)},`,
      `${paragraph(`הפרויקט <strong>${escapeHtml(projectName)}</strong> עבר לשלב חדש: <strong>${escapeHtml(stage)}</strong>.`)}
          ${paragraph("את ציר הזמן המלא ואת ההתקדמות אפשר לראות בפורטל.")}
          ${button(link, "לפרטים בפורטל")}
          ${loginHint}`,
    ),
  };
}

export function signatureRequestEmail({
  residentName,
  projectName,
  documentTitle,
  reminder,
  link,
}: ProjectEmailContext & { residentName: string; documentTitle: string; reminder: boolean }) {
  return {
    subject: reminder ? `תזכורת: ממתינים לחתימתכם — ${projectName}` : `מסמך חדש לחתימה: ${documentTitle}`,
    html: layout(
      `שלום ${escapeHtml(residentName)},`,
      `${paragraph(
        reminder
          ? `רצינו להזכיר שעוד לא חתמתם על <strong>${escapeHtml(documentTitle)}</strong> בפרויקט ${escapeHtml(projectName)}.`
          : `בפרויקט ${escapeHtml(projectName)} נוסף מסמך שדורש את חתימתכם: <strong>${escapeHtml(documentTitle)}</strong>.`,
      )}
          ${paragraph("אפשר לקרוא את המסמך במלואו ולחתום דיגיטלית בפורטל, בכמה דקות.")}
          ${button(link, "לקריאה וחתימה")}
          ${loginHint}`,
    ),
  };
}

export function signatureConfirmationEmail({ residentName, projectName, signedAt, link }: ProjectEmailContext & { residentName: string; signedAt: string }) {
  return {
    subject: `אישור חתימה — ${projectName}`,
    html: layout(
      `תודה, ${escapeHtml(residentName)}!`,
      `${paragraph(`החתימה שלכם על הסכם הפרויקט <strong>${escapeHtml(projectName)}</strong> התקבלה ונשמרה ב-${escapeHtml(signedAt)}.`)}
          ${paragraph("אישור החתימה ופרטיה זמינים לכם בפורטל בכל עת.")}
          ${button(link, "לאישור בפורטל")}`,
    ),
  };
}

export function newSignatureAlertEmail({ residentName, projectName, signedCount, totalResidents, link }: ProjectEmailContext & { residentName: string; signedCount: number; totalResidents: number }) {
  const percent = totalResidents ? Math.round((signedCount / totalResidents) * 100) : 0;
  return {
    subject: `חתימה חדשה: ${residentName} — ${projectName}`,
    html: layout(
      "חתימה חדשה בפרויקט",
      `${paragraph(`<strong>${escapeHtml(residentName)}</strong> חתם/ה על ההסכם בפרויקט ${escapeHtml(projectName)}.`)}
          ${paragraph(`בפרויקט חתמו עד עכשיו ${signedCount} מתוך ${totalResidents} דיירים (${percent}%).`)}
          ${button(link, "לדשבורד הפרויקט")}`,
    ),
  };
}

export function announcementEmail({ residentName, projectName, subject, message, link }: ProjectEmailContext & { residentName: string; subject: string; message: string }) {
  const body = escapeHtml(message).replace(/\n/g, "<br>");
  return {
    subject: `${subject} — ${projectName}`,
    html: layout(
      escapeHtml(subject),
      `${paragraph(`שלום ${escapeHtml(residentName)},`)}
          ${paragraph(body)}
          ${button(link, "לעדכונים בפורטל")}
          ${loginHint}`,
    ),
  };
}
