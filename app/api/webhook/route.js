import { searchAddress } from '@/lib/search';
import { sendMessage } from '@/lib/whatsapp';

const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN;
const TRIGGER = '@ask';

// GET — Meta webhook verification handshake
export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('hub.mode');
    const token = searchParams.get('hub.verify_token');
    const challenge = searchParams.get('hub.challenge');

    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
        console.log('Webhook verified successfully');
        return new Response(challenge, { status: 200 });
    }

    return new Response('Forbidden', { status: 403 });
}

// POST — Incoming WhatsApp messages
export async function POST(request) {
    const body = await request.json();

    if (body.object !== 'whatsapp_business_account') {
        return new Response('Not Found', { status: 404 });
    }

    for (const entry of body.entry ?? []) {
        for (const change of entry.changes ?? []) {
            const value = change.value;
            const messages = value?.messages ?? [];

            for (const message of messages) {
                // Only handle text messages
                if (message.type !== 'text') continue;

                const text = message.text.body.trim();

                // Check for @ask trigger (case-insensitive)
                if (!text.toLowerCase().startsWith(TRIGGER)) continue;

                // Extract address query after @ask
                const query = text.slice(TRIGGER.length).trim();

                if (!query) {
                    await sendMessage(
                        message.from,
                        'Please provide an address after @ask.\nExample: @ask 1600 Gest St'
                    );
                    continue;
                }

                console.log(`[WhatsApp Bot] Query from ${message.from}: "${query}"`);

                // Search database and send reply
                const reply = await searchAddress(query);
                await sendMessage(message.from, reply);

                console.log(`[WhatsApp Bot] Reply sent to ${message.from}`);
            }
        }
    }

    // Always return 200 to acknowledge receipt
    return new Response('OK', { status: 200 });
}
