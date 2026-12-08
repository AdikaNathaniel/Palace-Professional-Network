import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/// Text messages through Arkesel (https://developers.arkesel.com).
///
/// Needs ARKESEL_API_KEY; ARKESEL_SENDER_ID is the approved sender name shown
/// on the phone (at most 11 characters). Without the key, messages are only
/// logged - membership reviews still go through.
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly apiKey?: string;
  private readonly sender: string;

  constructor(config: ConfigService) {
    this.apiKey = config.get<string>('ARKESEL_API_KEY') || undefined;
    this.sender = (config.get<string>('ARKESEL_SENDER_ID') || 'IPC PPN').slice(0, 11);
  }

  /// Resolves to whether the message was accepted; never throws.
  async send(phoneNumber: string, message: string): Promise<boolean> {
    const recipient = toInternational(phoneNumber);
    if (!this.apiKey) {
      this.logger.warn(`ARKESEL_API_KEY is not set; SMS to ${recipient} not sent.`);
      return false;
    }
    try {
      const res = await fetch('https://sms.arkesel.com/api/v2/sms/send', {
        method: 'POST',
        headers: { 'api-key': this.apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: this.sender, message, recipients: [recipient] }),
      });
      const body = (await res.json().catch(() => null)) as { status?: string; message?: string } | null;
      if (!res.ok || body?.status !== 'success') {
        this.logger.error(`SMS to ${recipient} failed (${res.status}): ${body?.message ?? 'no details'}`);
        return false;
      }
      return true;
    } catch (err) {
      this.logger.error(`SMS to ${recipient} failed: ${(err as Error).message}`);
      return false;
    }
  }
}

/// "0244 123 456" / "+233244123456" -> "233244123456" (Ghana numbers).
export function toInternational(phoneNumber: string): string {
  const digits = phoneNumber.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 10) return `233${digits.slice(1)}`;
  return digits;
}
