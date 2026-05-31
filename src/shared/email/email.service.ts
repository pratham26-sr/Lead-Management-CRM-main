import nodemailer from 'nodemailer';
import { env } from '../../config/app.config';

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST || 'localhost',
  port: env.SMTP_PORT,
  auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  secure: env.SMTP_PORT === 465,
});

export async function sendEmail(
  to: string, subject: string, html: string
): Promise<void> {
  if (!env.SMTP_HOST) {
    console.log('[EMAIL DISABLED] Would send to:', to, '| Subject:', subject);
    return;
  }
  await transporter.sendMail({ from: env.SMTP_FROM, to, subject, html });
}

// Simple HTML templates
export const emailTemplates = {
  leadAssigned: (leadName: string, assigneeName: string) => ({
    subject: 'New Lead Assigned: ' + leadName,
    html: '<p>Hi ' + assigneeName + ',</p><p>A new lead <strong>' + leadName 
          + '</strong> has been assigned to you.</p>'
  }),
  followUpDue: (leadName: string) => ({
    subject: 'Follow-up Due: ' + leadName,
    html: '<p>Your follow-up for <strong>' + leadName + '</strong> is due now.</p>'
  }),
  followUpMissed: (leadName: string) => ({
    subject: 'Missed Follow-up: ' + leadName,
    html: '<p>You missed a follow-up for <strong>' + leadName + '</strong>.</p>'
  }),
};
