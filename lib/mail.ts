import { Resend } from 'resend';
import { getRequestForNotification } from './requests';
import { listAdminEmails } from './users';
import { customerConfirmation, staffNotice, type Message } from './mail-templates';

// Until banesta.mk is verified with the mail provider, messages go out from the provider's shared
// address. That address can only deliver to the account owner, which is enough to demonstrate the
// flow and not enough to use, so verifying the domain is what turns this on for real customers.
const DEFAULT_FROM = 'Банеста <onboarding@resend.dev>';

export function mailFrom(): string {
  return process.env.MAIL_FROM?.trim() || DEFAULT_FROM;
}

export function mailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

/**
 * Where the links in an email should point.
 *
 * The same order lib/auth.ts uses, minus the request: nothing is handling one by the time mail goes
 * out. AUTH_URL is what pins a deployment to one hostname, so a link in an email lands where the
 * Google sign-in will also work, rather than on a per-deployment URL that refuses it.
 */
export function siteUrl(): string {
  const configured = process.env.AUTH_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://localhost:3000';
}

async function send(to: string[], message: Message): Promise<void> {
  if (to.length === 0) return;
  const resend = new Resend(process.env.RESEND_API_KEY);
  const replyTo = process.env.MAIL_REPLY_TO?.trim();
  const { error } = await resend.emails.send({
    from: mailFrom(),
    to,
    subject: message.subject,
    text: message.text,
    html: message.html,
    ...(replyTo ? { replyTo } : {})
  });
  // The provider answers with an error rather than throwing, and a refused recipient is the normal
  // case before the domain is verified. Surface it in the log; never let it reach the caller.
  if (error) throw new Error(`${error.name}: ${error.message}`);
}

/**
 * Tell the customer what they asked for, and tell the shop that somebody is waiting.
 *
 * Called after the transaction has committed, and deliberately unable to fail: a request that is
 * saved is saved, and an unsent email must not turn that into an error on the customer's screen.
 * Each message is sent on its own, so a refused customer address still leaves staff notified.
 */
export async function sendNewRequestEmails(requestId: number): Promise<void> {
  if (!mailConfigured()) {
    console.warn('RESEND_API_KEY is not set, so no mail was sent for request', requestId);
    return;
  }

  try {
    const [request, admins] = await Promise.all([
      getRequestForNotification(requestId),
      listAdminEmails()
    ]);
    if (!request) {
      console.error('no request to notify about', requestId);
      return;
    }

    const results = await Promise.allSettled([
      request.customerEmail
        ? send([request.customerEmail], customerConfirmation(request, siteUrl()))
        : Promise.resolve(),
      send(admins, staffNotice(request, siteUrl()))
    ]);
    for (const [index, result] of results.entries()) {
      if (result.status === 'rejected') {
        console.error(
          `${index === 0 ? 'customer' : 'staff'} mail for request ${request.reference} failed`,
          result.reason
        );
      }
    }
  } catch (error) {
    console.error('could not send mail for request', requestId, error);
  }
}
