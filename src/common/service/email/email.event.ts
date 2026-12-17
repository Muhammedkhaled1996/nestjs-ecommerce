import { EventEmitter } from "node:events";
import { EmailSubjectEnum } from "../../enum/user.enum.js";
import { sendEmail } from "./email.service.js";
import { verifyEmailTemplate } from "./email.templates.js";


export const emailEvent = new EventEmitter();

emailEvent.on(
  "sendEmail",
  async ({
    subject = EmailSubjectEnum.CONFIRM_EMAIL,
    recipients,
    data,
  }: {
    subject?: EmailSubjectEnum;
    recipients: { to?: string[]; cc?: string[]; bcc?: string[] };
    data: any;
  }) => {
    try {
      await sendEmail({
        ...recipients,
        subject,
        html: verifyEmailTemplate({ subject, data  }),
      });
    } catch (error) {
      console.log(error);
    }
  },
);
