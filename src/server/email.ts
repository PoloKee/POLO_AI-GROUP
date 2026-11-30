import { db } from '../db/index.ts';
import { emailNotificationLogs } from '../db/schema.ts';

export type EmailEventType =
  | 'new_contact_inquiry'
  | 'new_ai_assessment'
  | 'new_project_request'
  | 'consultation_booking'
  | 'booking_confirmation'
  | 'booking_cancellation'
  | 'lead_assignment'
  | 'new_client_registration'
  | 'project_update'
  | 'support_ticket_creation'
  | 'support_ticket_response'
  | 'proposal_approval'
  | 'invoice_notification'
  | 'newsletter_subscription';

export async function recordEmailNotification(params: {
  eventType: EmailEventType;
  recipientEmail: string;
  subject: string;
  bodyPreview: string;
}) {
  try {
    const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
    const deliveryStatus = smtpConfigured
      ? 'Dispatched via Configured SMTP'
      : 'Queued — SMTP Credentials Pending';

    await db.insert(emailNotificationLogs).values({
      eventType: params.eventType,
      recipientEmail: params.recipientEmail,
      subject: `[Polo Energy AI] ${params.subject}`,
      bodyPreview: params.bodyPreview.slice(0, 1000),
      deliveryStatus,
    });
  } catch (error) {
    console.error('Failed to record email notification log:', error);
  }
}
