import nodemailer, { Transporter } from 'nodemailer';
import { getSystemConfigDao } from '../dao/index.js';
import { EmailConfig } from '../types/index.js';

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/**
 * EmailService - sends transactional mail (email verification, password reset)
 * using the SMTP settings stored in SystemConfig.email.
 */
export type EmailLocale = 'en' | 'zh' | 'fr' | 'tr' | 'vi';

interface EmailActionStrings {
  subject: string;
  heading: string;
  intro: string;
  buttonText: string;
  expiryNote: string;
}

interface EmailLocaleStrings {
  verify: EmailActionStrings;
  reset: EmailActionStrings;
  test: {
    subject: string;
    body: string;
  };
  greeting: (escapedUsername: string) => string;
  linkFallback: string;
  footer: string;
}

const EMAIL_TRANSLATIONS: Record<EmailLocale, EmailLocaleStrings> = {
  en: {
    verify: {
      subject: 'Verify Email Address',
      heading: 'Verify your email address',
      intro: 'Thanks for signing up. Click the button below to verify your email address:',
      buttonText: 'Verify Email',
      expiryNote: 'This link expires in 24 hours. If you did not sign up, please ignore this email.',
    },
    reset: {
      subject: 'Reset Password',
      heading: 'Reset your password',
      intro: 'We received a request to reset your password. Click the button below to continue:',
      buttonText: 'Reset Password',
      expiryNote:
        'This link expires in 1 hour. If you did not request a reset, please ignore this email.',
    },
    test: {
      subject: 'Test Email',
      body: 'This is a test email from xiaozhi-mcphub. Receiving it means your SMTP settings work.',
    },
    greeting: (name) => `Hello <strong>${name}</strong>,`,
    linkFallback: 'Or copy this link into your browser:',
    footer: 'This email was sent automatically by xiaozhi-mcphub. Please do not reply.',
  },
  zh: {
    verify: {
      subject: '验证邮箱地址',
      heading: '验证邮箱地址',
      intro: '感谢注册。点击下面的按钮验证你的邮箱地址：',
      buttonText: '验证邮箱',
      expiryNote: '此链接将在 24 小时后失效；如果你没有注册账号，请忽略此邮件。',
    },
    reset: {
      subject: '重置密码',
      heading: '重置密码',
      intro: '我们收到了你的密码重置请求。点击下面的按钮重置你的密码：',
      buttonText: '重置密码',
      expiryNote: '此链接将在 1 小时后失效；如果你没有请求重置密码，请忽略此邮件。',
    },
    test: {
      subject: '测试邮件',
      body: '这是一封来自 xiaozhi-mcphub 的测试邮件。收到即表示 SMTP 配置正确。',
    },
    greeting: (name) => `你好，<strong>${name}</strong>，`,
    linkFallback: '或者复制以下链接到浏览器：',
    footer: '此邮件由 xiaozhi-mcphub 系统自动发送，请勿直接回复。',
  },
  vi: {
    verify: {
      subject: 'Xác minh địa chỉ email',
      heading: 'Xác minh địa chỉ email của bạn',
      intro: 'Cảm ơn bạn đã đăng ký. Nhấp vào nút bên dưới để xác minh địa chỉ email của bạn:',
      buttonText: 'Xác minh email',
      expiryNote:
        'Liên kết này sẽ hết hạn sau 24 giờ. Nếu bạn không đăng ký tài khoản, vui lòng bỏ qua email này.',
    },
    reset: {
      subject: 'Đặt lại mật khẩu',
      heading: 'Đặt lại mật khẩu của bạn',
      intro: 'Chúng tôi đã nhận được yêu cầu đặt lại mật khẩu của bạn. Nhấp vào nút bên dưới để tiếp tục:',
      buttonText: 'Đặt lại mật khẩu',
      expiryNote:
        'Liên kết này sẽ hết hạn sau 1 giờ. Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.',
    },
    test: {
      subject: 'Email thử nghiệm',
      body: 'Đây là email thử nghiệm từ xiaozhi-mcphub. Nếu bạn nhận được email này, cấu hình SMTP của bạn đã hoạt động.',
    },
    greeting: (name) => `Xin chào <strong>${name}</strong>,`,
    linkFallback: 'Hoặc sao chép liên kết này vào trình duyệt của bạn:',
    footer: 'Email này được gửi tự động bởi xiaozhi-mcphub. Vui lòng không trả lời trực tiếp.',
  },
  fr: {
    verify: {
      subject: 'Vérifier votre adresse e-mail',
      heading: 'Vérifiez votre adresse e-mail',
      intro: 'Merci de votre inscription. Cliquez sur le bouton ci-dessous pour vérifier votre adresse e-mail :',
      buttonText: 'Vérifier l’e-mail',
      expiryNote:
        'Ce lien expire dans 24 heures. Si vous n’êtes pas à l’origine de cette inscription, veuillez ignorer cet e-mail.',
    },
    reset: {
      subject: 'Réinitialiser le mot de passe',
      heading: 'Réinitialisez votre mot de passe',
      intro:
        'Nous avons reçu une demande de réinitialisation de votre mot de passe. Cliquez sur le bouton ci-dessous pour continuer :',
      buttonText: 'Réinitialiser le mot de passe',
      expiryNote:
        'Ce lien expire dans 1 heure. Si vous n’avez pas demandé de réinitialisation, veuillez ignorer cet e-mail.',
    },
    test: {
      subject: 'E-mail de test',
      body: 'Ceci est un e-mail de test envoyé par xiaozhi-mcphub. Sa réception confirme que vos paramètres SMTP fonctionnent.',
    },
    greeting: (name) => `Bonjour <strong>${name}</strong>,`,
    linkFallback: 'Ou copiez ce lien dans votre navigateur :',
    footer: 'Cet e-mail a été envoyé automatiquement par xiaozhi-mcphub. Veuillez ne pas y répondre.',
  },
  tr: {
    verify: {
      subject: 'E-posta Adresini Doğrula',
      heading: 'E-posta adresinizi doğrulayın',
      intro: 'Kayıt olduğunuz için teşekkürler. E-posta adresinizi doğrulamak için aşağıdaki düğmeye tıklayın:',
      buttonText: 'E-postayı Doğrula',
      expiryNote:
        'Bu bağlantı 24 saat içinde geçerliliğini yitirir. Kayıt olmadıysanız lütfen bu e-postayı yok sayın.',
    },
    reset: {
      subject: 'Şifreyi Sıfırla',
      heading: 'Şifrenizi sıfırlayın',
      intro: 'Şifrenizi sıfırlamak için bir istek aldık. Devam etmek için aşağıdaki düğmeye tıklayın:',
      buttonText: 'Şifreyi Sıfırla',
      expiryNote:
        'Bu bağlantı 1 saat içinde geçerliliğini yitirir. Sıfırlama talebinde bulunmadıysanız lütfen bu e-postayı yok sayın.',
    },
    test: {
      subject: 'Test E-postası',
      body: 'Bu, xiaozhi-mcphub tarafından gönderilen bir test e-postasıdır. Bu e-postayı almanız SMTP ayarlarınızın çalıştığını gösterir.',
    },
    greeting: (name) => `Merhaba <strong>${name}</strong>,`,
    linkFallback: 'Veya bu bağlantıyı tarayıcınıza kopyalayın:',
    footer: 'Bu e-posta xiaozhi-mcphub tarafından otomatik olarak gönderilmiştir. Lütfen yanıtlamayın.',
  },
};

export const normalizeEmailLanguage = (language?: string): EmailLocale => {
  if (!language || typeof language !== 'string') {
    return 'en';
  }
  const primary = language.split(',')[0].split(';')[0].trim().toLowerCase();
  const base = primary.split('-')[0];
  if (base === 'zh' || base === 'en' || base === 'vi' || base === 'fr' || base === 'tr') {
    return base;
  }
  return 'en';
};

export const resolveEmailLanguageFromRequest = (req: {
  body?: Record<string, any>;
  language?: string;
  headers?: Record<string, string | string[] | undefined>;
}): EmailLocale => {
  const bodyLang = typeof req.body?.language === 'string' ? req.body.language.trim() : '';
  if (bodyLang) {
    return normalizeEmailLanguage(bodyLang);
  }
  const customHeader = req.headers?.['x-language'];
  const customLang = Array.isArray(customHeader) ? customHeader[0] : customHeader;
  if (customLang && customLang.trim()) {
    return normalizeEmailLanguage(customLang);
  }
  if (typeof req.language === 'string' && req.language.trim()) {
    return normalizeEmailLanguage(req.language);
  }
  const acceptHeader = req.headers?.['accept-language'];
  const acceptLang = Array.isArray(acceptHeader) ? acceptHeader[0] : acceptHeader;
  if (acceptLang && acceptLang.trim()) {
    return normalizeEmailLanguage(acceptLang);
  }
  return 'en';
};

export class EmailService {
  private async getEmailConfig(): Promise<EmailConfig | undefined> {
    try {
      const systemConfig = await getSystemConfigDao().get();
      return systemConfig?.email;
    } catch {
      return undefined;
    }
  }

  async isEnabled(): Promise<boolean> {
    const emailConfig = await this.getEmailConfig();
    return Boolean(
      emailConfig?.enabled &&
        emailConfig.host &&
        emailConfig.port &&
        emailConfig.user &&
        emailConfig.password,
    );
  }

  private async createTransporter(): Promise<Transporter | null> {
    const emailConfig = await this.getEmailConfig();

    if (!emailConfig || !emailConfig.enabled) {
      return null;
    }
    if (!emailConfig.host || !emailConfig.port || !emailConfig.user || !emailConfig.password) {
      return null;
    }

    return nodemailer.createTransport({
      host: emailConfig.host,
      port: emailConfig.port,
      secure: emailConfig.secure || false,
      auth: {
        user: emailConfig.user,
        pass: emailConfig.password,
      },
    });
  }

  async sendEmail(to: string, subject: string, html: string): Promise<boolean> {
    try {
      const transporter = await this.createTransporter();
      if (!transporter) {
        console.error('[email] transporter unavailable — SMTP not configured or disabled');
        return false;
      }

      const emailConfig = await this.getEmailConfig();
      const fromName = emailConfig?.fromName || 'xiaozhi-mcphub';
      const fromEmail = emailConfig?.fromEmail || emailConfig?.user;

      await transporter.sendMail({
        from: `"${fromName}" <${fromEmail}>`,
        to,
        subject,
        html,
      });
      return true;
    } catch (error) {
      console.error('[email] failed to send:', error);
      return false;
    }
  }

  /** Verify SMTP connectivity with the stored settings. */
  async verifyConfiguration(): Promise<boolean> {
    try {
      const transporter = await this.createTransporter();
      if (!transporter) return false;
      await transporter.verify();
      return true;
    } catch (error) {
      console.error('[email] configuration verify failed:', error);
      return false;
    }
  }

  private async resolveBaseUrl(baseUrl?: string): Promise<string> {
    if (baseUrl) return baseUrl.replace(/\/+$/, '');
    const emailConfig = await this.getEmailConfig();
    return (emailConfig?.baseUrl || 'http://localhost:3000').replace(/\/+$/, '');
  }

  async sendEmailVerificationEmail(
    to: string,
    username: string,
    verificationToken: string,
    language: string = 'en',
    baseUrl?: string,
  ): Promise<boolean> {
    const locale = normalizeEmailLanguage(language);
    const strings = EMAIL_TRANSLATIONS[locale];
    const base = await this.resolveBaseUrl(baseUrl);
    const verificationUrl = `${base}/verify-email?token=${verificationToken}`;
    const html = this.renderActionEmail({
      locale,
      username,
      actionUrl: verificationUrl,
      heading: strings.verify.heading,
      intro: strings.verify.intro,
      buttonText: strings.verify.buttonText,
      expiryNote: strings.verify.expiryNote,
    });
    return this.sendEmail(to, strings.verify.subject, html);
  }

  async sendPasswordResetEmail(
    to: string,
    username: string,
    resetToken: string,
    language: string = 'en',
    baseUrl?: string,
  ): Promise<boolean> {
    const locale = normalizeEmailLanguage(language);
    const strings = EMAIL_TRANSLATIONS[locale];
    const base = await this.resolveBaseUrl(baseUrl);
    const resetUrl = `${base}/reset-password?token=${resetToken}`;
    const html = this.renderActionEmail({
      locale,
      username,
      actionUrl: resetUrl,
      heading: strings.reset.heading,
      intro: strings.reset.intro,
      buttonText: strings.reset.buttonText,
      expiryNote: strings.reset.expiryNote,
    });
    return this.sendEmail(to, strings.reset.subject, html);
  }

  async sendTestEmail(to: string, language: string = 'en'): Promise<boolean> {
    const locale = normalizeEmailLanguage(language);
    const strings = EMAIL_TRANSLATIONS[locale];
    return this.sendEmail(
      to,
      strings.test.subject,
      `<p style="font-family:sans-serif;font-size:14px;color:#333;">${strings.test.body}</p>`,
    );
  }

  /** Shared minimal template for action emails (verify / reset). */
  private renderActionEmail(input: {
    locale: EmailLocale;
    username: string;
    actionUrl: string;
    heading: string;
    intro: string;
    buttonText: string;
    expiryNote: string;
  }): string {
    const { username, actionUrl, heading, intro, buttonText, expiryNote, locale } = input;
    const strings = EMAIL_TRANSLATIONS[locale];

    return `<!DOCTYPE html>
<html lang="${locale}">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:20px;">
  <div style="background:#f9fafb;border-radius:8px;padding:30px;">
    <div style="text-align:center;margin-bottom:24px;">
      <h1 style="color:#2563eb;font-size:24px;margin:0;">xiaozhi-mcphub</h1>
    </div>
    <div style="background:#fff;border-radius:6px;padding:25px;">
      <h2 style="margin-top:0;">${heading}</h2>
      <p>${strings.greeting(escapeHtml(username))}</p>
      <p>${intro}</p>
      <div style="text-align:center;">
        <a href="${actionUrl}" style="display:inline-block;padding:12px 30px;background:#2563eb;color:#fff !important;text-decoration:none;border-radius:6px;font-weight:500;margin:16px 0;">${buttonText}</a>
      </div>
      <p>${strings.linkFallback}</p>
      <p style="word-break:break-all;color:#2563eb;">${actionUrl}</p>
      <div style="background:#fef3c7;border-left:4px solid #f59e0b;padding:12px;margin:15px 0;border-radius:4px;">${expiryNote}</div>
    </div>
    <div style="text-align:center;color:#6b7280;font-size:12px;margin-top:16px;">
      <p>${strings.footer}</p>
    </div>
  </div>
</body>
</html>`;
  }
}

let emailServiceInstance: EmailService | null = null;

export function getEmailService(): EmailService {
  if (!emailServiceInstance) {
    emailServiceInstance = new EmailService();
  }
  return emailServiceInstance;
}
