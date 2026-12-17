import { Resend } from "resend";

const globalForResend = globalThis as unknown as {
  resend: Resend | undefined;
};

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;

  if (!globalForResend.resend) {
    globalForResend.resend = new Resend(apiKey);
  }
  return globalForResend.resend;
}

function getFromEmail(): string {
  return (
    process.env.RESEND_FROM_EMAIL ||
    "Himalayan FMCG ERP <noreply@himalayanfmcg.com.np>"
  );
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `
    <div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #F0F1F9; padding: 32px 16px; color: #162B4C;">
      <div style="max-width: 580px; margin: 0 auto; background-color: #FCFBFD; border: 1px solid #E2E5EF; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #162B4C; padding: 20px 28px; border-bottom: 3px solid #22A2EA;">
          <div style="font-size: 16px; font-weight: 700; color: #FCFBFD; letter-spacing: -0.01em;">
            Himalayan FMCG
          </div>
          <div style="font-size: 11px; color: #94A3B8; margin-top: 2px;">
            Multi-Node Inventory &amp; Stock Visibility System
          </div>
        </div>
        <div style="padding: 28px;">
          <h1 style="font-size: 18px; font-weight: 700; color: #162B4C; margin: 0 0 14px 0;">
            ${title}
          </h1>
          ${bodyHtml}
        </div>
        <div style="background-color: #F8FAFC; padding: 16px 28px; border-top: 1px solid #E2E5EF; font-size: 11px; color: #64748B;">
          This is an automated transactional message from Himalayan FMCG ERP. Please do not reply directly to this email.
        </div>
      </div>
    </div>
  `;
}

async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  const resend = getResendClient();
  if (!resend) {
    console.warn(
      `[Resend] RESEND_API_KEY not configured. Skipped email "${params.subject}" to ${params.to}.`
    );
    return { sent: false, skipped: true };
  }

  try {
    const { error } = await resend.emails.send({
      from: getFromEmail(),
      to: params.to,
      subject: params.subject,
      html: params.html,
    });

    if (error) {
      console.error("[Resend] Failed to send email:", error);
      return { sent: false, error: error.message };
    }

    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown email error";
    console.error("[Resend] Unexpected error:", message);
    return { sent: false, error: message };
  }
}

export async function sendCompanyApplicationReceivedEmail(params: {
  to: string;
  applicantName: string;
  companyName: string;
  panVat: string;
  applicationId: string;
}) {
  const html = wrapEmailLayout(
    "Company Registration Application Received",
    `
      <p style="font-size: 13px; color: #334155; line-height: 1.6; margin: 0 0 14px 0;">
        Hello ${params.applicantName},
      </p>
      <p style="font-size: 13px; color: #334155; line-height: 1.6; margin: 0 0 16px 0;">
        Thank you for registering <strong>${params.companyName}</strong> on the Himalayan FMCG Multi-Node Inventory &amp; Distribution Platform. Your application has been submitted for Platform Admin review.
      </p>
      <table style="width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 18px;">
        <tr>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E5EF; color: #64748B;">Application ID</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E5EF; font-weight: 600; font-family: monospace;">${params.applicationId}</td>
        </tr>
        <tr>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E5EF; color: #64748B;">Company Name</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E5EF; font-weight: 600;">${params.companyName}</td>
        </tr>
        <tr>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E5EF; color: #64748B;">PAN / VAT</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E5EF; font-weight: 600; font-family: monospace;">${params.panVat}</td>
        </tr>
        <tr>
          <td style="padding: 8px 10px; color: #64748B;">Current Status</td>
          <td style="padding: 8px 10px; font-weight: 600; color: #D97706;">Submitted — Pending Platform Admin Approval</td>
        </tr>
      </table>
      <p style="font-size: 12px; color: #64748B; line-height: 1.5; margin: 0;">
        Dashboard access remains restricted until a Platform Administrator verifies your legal documents and approves your company account. You will receive an email notification once approved.
      </p>
    `
  );

  return sendEmail({
    to: params.to,
    subject: `Application Received: ${params.companyName} (${params.applicationId.slice(0, 8).toUpperCase()})`,
    html,
  });
}

export async function sendPlatformAdminNewApplicationAlert(params: {
  companyName: string;
  applicantName: string;
  applicantEmail: string;
  panVat: string;
  applicationId: string;
  reviewUrl: string;
}) {
  const alertEmail = process.env.PLATFORM_ADMIN_ALERT_EMAIL;
  if (!alertEmail) {
    return { sent: false, skipped: true };
  }

  const html = wrapEmailLayout(
    "New Company Registration Pending Review",
    `
      <p style="font-size: 13px; color: #334155; line-height: 1.6; margin: 0 0 14px 0;">
        A new company registration application requires Platform Admin verification:
      </p>
      <ul style="font-size: 13px; color: #334155; line-height: 1.7; padding-left: 18px; margin: 0 0 18px 0;">
        <li><strong>Company:</strong> ${params.companyName}</li>
        <li><strong>PAN / VAT:</strong> ${params.panVat}</li>
        <li><strong>Applicant:</strong> ${params.applicantName} (${params.applicantEmail})</li>
        <li><strong>Application ID:</strong> ${params.applicationId}</li>
      </ul>
      <a href="${params.reviewUrl}" style="display: inline-block; background-color: #162B4C; color: #FFFFFF; font-size: 13px; font-weight: 600; text-decoration: none; padding: 10px 18px; border-radius: 6px;">
        Review Application
      </a>
    `
  );

  return sendEmail({
    to: alertEmail,
    subject: `[Action Required] New Company Application: ${params.companyName}`,
    html,
  });
}

export async function sendCompanyApplicationApprovedEmail(params: {
  to: string;
  applicantName: string;
  companyName: string;
  loginUrl: string;
}) {
  const html = wrapEmailLayout(
    "Company Application Approved",
    `
      <p style="font-size: 13px; color: #334155; line-height: 1.6; margin: 0 0 14px 0;">
        Hello ${params.applicantName},
      </p>
      <p style="font-size: 13px; color: #334155; line-height: 1.6; margin: 0 0 18px 0;">
        Your registration for <strong>${params.companyName}</strong> has been approved by our Platform Admin team. Your Company Admin account is now active.
      </p>
      <a href="${params.loginUrl}" style="display: inline-block; background-color: #22A2EA; color: #FFFFFF; font-size: 13px; font-weight: 600; text-decoration: none; padding: 10px 18px; border-radius: 6px;">
        Sign In to Company Admin Portal
      </a>
    `
  );

  return sendEmail({
    to: params.to,
    subject: `Approved: ${params.companyName} is now active on Himalayan FMCG`,
    html,
  });
}

export async function sendCompanyApplicationRejectedEmail(params: {
  to: string;
  applicantName: string;
  companyName: string;
  reason: string;
}) {
  const html = wrapEmailLayout(
    "Company Application Update",
    `
      <p style="font-size: 13px; color: #334155; line-height: 1.6; margin: 0 0 14px 0;">
        Hello ${params.applicantName},
      </p>
      <p style="font-size: 13px; color: #334155; line-height: 1.6; margin: 0 0 14px 0;">
        Unfortunately, the registration application for <strong>${params.companyName}</strong> could not be approved at this time.
      </p>
      <div style="padding: 14px; background-color: #FEECE8; border: 1px solid #FECACA; border-radius: 8px; font-size: 13px; color: #991B1B; margin-bottom: 14px;">
        <strong>Reason:</strong> ${params.reason}
      </div>
      <p style="font-size: 12px; color: #64748B; margin: 0;">
        If you believe this was in error or would like to provide updated documentation, please contact support or submit a new registration application.
      </p>
    `
  );

  return sendEmail({
    to: params.to,
    subject: `Application Update: ${params.companyName}`,
    html,
  });
}

export async function sendCompanyApplicationInfoRequestedEmail(params: {
  to: string;
  applicantName: string;
  companyName: string;
  message: string;
  actionUrl: string;
}) {
  const html = wrapEmailLayout(
    "Additional Information Requested",
    `
      <p style="font-size: 13px; color: #334155; line-height: 1.6; margin: 0 0 14px 0;">
        Hello ${params.applicantName},
      </p>
      <p style="font-size: 13px; color: #334155; line-height: 1.6; margin: 0 0 14px 0;">
        Our Platform Admin team reviewed your registration application for <strong>${params.companyName}</strong> and requires additional information or updated documentation before proceeding:
      </p>
      <div style="padding: 14px; background-color: #FEF3C7; border: 1px solid #FDE68A; border-radius: 8px; font-size: 13px; color: #92400E; margin-bottom: 18px; white-space: pre-wrap;">
        ${params.message}
      </div>
      <div style="margin: 20px 0;">
        <a href="${params.actionUrl}" style="display: inline-block; background-color: #22A2EA; color: #FFFFFF; font-size: 13px; font-weight: 600; text-decoration: none; padding: 10px 18px; border-radius: 6px;">
          Respond &amp; Submit Information
        </a>
      </div>
      <p style="font-size: 12px; color: #64748B; margin: 0;">
        Sign in with your registered email and password to view the request and submit your response.
      </p>
    `
  );

  return sendEmail({
    to: params.to,
    subject: `Action Required: Additional Information for ${params.companyName}`,
    html,
  });
}

export async function sendPasswordResetEmail(params: {
  to: string;
  resetUrl: string;
}) {
  const html = wrapEmailLayout(
    "Reset Your Password",
    `
      <p style="font-size: 13px; color: #334155; line-height: 1.6; margin: 0 0 14px 0;">
        We received a request to reset the password for your Himalayan FMCG ERP account. Click the button below to choose a new password:
      </p>
      <div style="margin: 20px 0;">
        <a href="${params.resetUrl}" style="display: inline-block; background-color: #22A2EA; color: #FFFFFF; font-size: 13px; font-weight: 600; text-decoration: none; padding: 10px 18px; border-radius: 6px;">
          Reset Password
        </a>
      </div>
      <p style="font-size: 12px; color: #64748B; line-height: 1.5; margin: 0;">
        If you did not request a password reset, you can safely ignore this email.
      </p>
    `
  );

  return sendEmail({
    to: params.to,
    subject: "Reset your Himalayan FMCG ERP password",
    html,
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendSalesmanInvitationEmail(params: {
  to: string;
  salesmanName: string;
  distributorName: string;
  salesmanCode: string;
  assignedBeatName: string | null;
  invitationUrl: string;
  expiresAt: Date;
}) {
  const safeName = escapeHtml(params.salesmanName || "Team Member");
  const safeDistributor = escapeHtml(params.distributorName);
  const safeCode = escapeHtml(params.salesmanCode);
  const safeBeat = params.assignedBeatName ? escapeHtml(params.assignedBeatName) : "Unassigned";
  const expiryLabel = params.expiresAt.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const html = wrapEmailLayout(
    "You're Invited to Join INSTOCK Salesman Portal",
    `
      <p style="font-size: 13px; color: #334155; line-height: 1.6; margin: 0 0 14px 0;">
        Hello ${safeName},
      </p>
      <p style="font-size: 13px; color: #334155; line-height: 1.6; margin: 0 0 16px 0;">
        <strong>${safeDistributor}</strong> has invited you to activate your field salesman account on the INSTOCK Inventory &amp; Distribution Platform.
      </p>
      <table style="width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 18px;">
        <tr>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E5EF; color: #64748B;">Distributor</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E5EF; font-weight: 600;">${safeDistributor}</td>
        </tr>
        <tr>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E5EF; color: #64748B;">Salesman Code</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E5EF; font-weight: 600; font-family: monospace;">${safeCode}</td>
        </tr>
        <tr>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E5EF; color: #64748B;">Assigned Beat</td>
          <td style="padding: 8px 10px; border-bottom: 1px solid #E2E5EF; font-weight: 600;">${safeBeat}</td>
        </tr>
        <tr>
          <td style="padding: 8px 10px; color: #64748B;">Link Expires</td>
          <td style="padding: 8px 10px; font-weight: 600;">${escapeHtml(expiryLabel)}</td>
        </tr>
      </table>
      <div style="margin: 20px 0;">
        <a href="${params.invitationUrl}" style="display: inline-block; background-color: #22A2EA; color: #FFFFFF; font-size: 13px; font-weight: 600; text-decoration: none; padding: 10px 18px; border-radius: 6px;">
          Accept Invitation &amp; Set Password
        </a>
      </div>
      <p style="font-size: 12px; color: #64748B; line-height: 1.5; margin: 0;">
        If the button above does not work, copy and paste this link into your browser:<br />
        <span style="word-break: break-all; font-family: monospace; color: #334155;">${escapeHtml(params.invitationUrl)}</span>
      </p>
    `
  );

  return sendEmail({
    to: params.to,
    subject: `Invitation to join ${params.distributorName} on INSTOCK`,
    html,
  });
}
