export class EmailService {
  constructor() {}

  async sendEmail(email: string, subject: string, text: string): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log('Email sent', email, subject, text);
        resolve();
      }, 1000);
    });
  }
}
