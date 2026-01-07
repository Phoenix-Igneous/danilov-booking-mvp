import twilio from "twilio";

const sid = process.env.TWILIO_ACCOUNT_SID!;
const token = process.env.TWILIO_AUTH_TOKEN!;
const from = process.env.TWILIO_FROM!;

const client = twilio(sid, token);

export async function sendSms(to: string, body: string) {
  if (!to) return;
  await client.messages.create({ from, to, body });
}
