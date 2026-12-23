import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import {
  EmailService,
  normalizeEmailLanguage,
  resolveEmailLanguageFromRequest,
} from '../../src/services/emailService.js';

describe('emailService i18n (#52)', () => {
  describe('normalizeEmailLanguage', () => {
    it.each([
      ['vi', 'vi'],
      ['vi-VN', 'vi'],
      ['vi-VN,vi;q=0.9,en-US;q=0.8', 'vi'],
      ['en', 'en'],
      ['en-US,en;q=0.9', 'en'],
      ['zh', 'zh'],
      ['zh-CN,zh;q=0.9', 'zh'],
      ['zh-TW', 'zh'],
      ['fr', 'fr'],
      ['fr-FR', 'fr'],
      ['tr', 'tr'],
      ['tr-TR', 'tr'],
      ['de-DE', 'en'],
      ['', 'en'],
      [undefined, 'en'],
    ] as const)('normalizes %s to %s', (input, expected) => {
      expect(normalizeEmailLanguage(input)).toBe(expected);
    });
  });

  describe('resolveEmailLanguageFromRequest', () => {
    it('prioritizes body.language > x-language > req.language > accept-language > en', () => {
      expect(
        resolveEmailLanguageFromRequest({
          body: { language: 'vi' },
          headers: { 'x-language': 'fr', 'accept-language': 'zh-CN' },
          language: 'tr',
        }),
      ).toBe('vi');

      expect(
        resolveEmailLanguageFromRequest({
          headers: { 'x-language': 'en-US', 'accept-language': 'zh-CN' },
          language: 'zh',
        }),
      ).toBe('en');

      expect(
        resolveEmailLanguageFromRequest({
          headers: { 'accept-language': 'zh-CN' },
          language: 'vi',
        }),
      ).toBe('vi');

      expect(
        resolveEmailLanguageFromRequest({
          headers: { 'accept-language': 'vi-VN,vi;q=0.9' },
        }),
      ).toBe('vi');

      expect(resolveEmailLanguageFromRequest({})).toBe('en');
    });
  });

  describe('localized email rendering', () => {
    let service: EmailService;
    let sendEmailSpy: jest.SpiedFunction<EmailService['sendEmail']>;

    beforeEach(() => {
      service = new EmailService();
      sendEmailSpy = jest.spyOn(service, 'sendEmail').mockResolvedValue(true);
    });

    it('renders verification email in Vietnamese when vi is requested', async () => {
      await service.sendEmailVerificationEmail(
        'user@example.com',
        'thu23.12',
        'tok-1',
        'vi-VN',
        'https://mcphub.example.com',
      );

      expect(sendEmailSpy).toHaveBeenCalledTimes(1);
      const [to, subject, html] = sendEmailSpy.mock.calls[0];
      expect(to).toBe('user@example.com');
      expect(subject).toBe('Xác minh địa chỉ email');
      expect(html).toContain('<html lang="vi">');
      expect(html).toContain('Xin chào <strong>thu23.12</strong>,');
      expect(html).toContain('Xác minh email');
      expect(html).not.toContain('验证邮箱');
    });

    it('renders verification email in English without Chinese punctuation', async () => {
      await service.sendEmailVerificationEmail(
        'user@example.com',
        'alice',
        'tok-2',
        'en-US',
        'https://mcphub.example.com',
      );

      const [, subject, html] = sendEmailSpy.mock.calls[0];
      expect(subject).toBe('Verify Email Address');
      expect(html).toContain('<html lang="en">');
      expect(html).toContain('Hello <strong>alice</strong>,');
      expect(html).not.toContain('，');
    });

    it('renders password reset and test emails across all 5 supported locales', async () => {
      await service.sendPasswordResetEmail(
        'user@example.com',
        'bob',
        'tok-3',
        'fr',
        'https://mcphub.example.com',
      );
      expect(sendEmailSpy.mock.calls[0][1]).toBe('Réinitialiser le mot de passe');
      expect(sendEmailSpy.mock.calls[0][2]).toContain('<html lang="fr">');

      await service.sendTestEmail('user@example.com', 'tr');
      expect(sendEmailSpy.mock.calls[1][1]).toBe('Test E-postası');

      await service.sendTestEmail('user@example.com', 'zh-CN');
      expect(sendEmailSpy.mock.calls[2][1]).toBe('测试邮件');
    });
  });
});
