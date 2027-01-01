import { createTransport } from 'nodemailer';
import type { Settings } from './settings';

/** Sends six numbers to an address. It fails when the mailbox does not take the mail. */
export type Mail = (to: string, code: string) => Promise<void>;

const PATIENCE = 10_000;

/** Through the owner's mailbox. */
export function mailFrom({ host, port, user, password }: NonNullable<Settings['mail']>): Mail {
  const box = createTransport({
    host, port, secure: port === 465, requireTLS: port !== 465,
    auth: { user, pass: password },
    connectionTimeout: PATIENCE, greetingTimeout: PATIENCE, socketTimeout: PATIENCE,
  });
  return async (to, code) => {
    await box.sendMail({
      from: { name: 'Basket Buddy', address: user },
      to: { name: '', address: to },
      subject: `${code} is your Basket Buddy code`,
      text: `${code}\n\nType these six numbers in Basket Buddy to sign in. They work for 10 minutes.\n\nIf you did not ask for them, you can ignore this mail.\n`,
    });
  };
}

/** For trying it without a mailbox: nothing is sent, and the code is always this one. */
export const FAKE_CODE = '123456';
export const fakeMail: Mail = async () => {};
