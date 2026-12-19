import { EmailSubjectEnum } from "../../enum/user.enum.js";

type TemplateParams = {
  text: string | number;
  subject: EmailSubjectEnum;
};

export const templates: Record<
  EmailSubjectEnum,
  (params: TemplateParams) => string
> = {
  [EmailSubjectEnum.CONFIRM_EMAIL]: ({ text }) => {
    return `رمز التحقق لتأكيد حسابك هو: *${text}*\nصالح لمدة دقيقتين، لا تشاركه مع أحد.`;
  },
  [EmailSubjectEnum.FORGET_PASSWORD]: ({ text }) => {
    return `رمز التحقق لإعادة تعيين كلمة المرور هو: *${text}*\nصالح لمدة دقيقتين، لا تشاركه مع أحد.`;
  },
};

export const verifyWhatsAppTemplate = ({ text, subject }: TemplateParams): string => {
  const template = templates[subject];
  if (!template) {
    throw new Error(`No WhatsApp template found for subject: ${subject}`);
  }
  return template({ text, subject });
};