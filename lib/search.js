import supabase from './supabase';

const APP_BASE_URL = process.env.APP_BASE_URL;

// Strip HTML tags and return plain text
function toPlainText(html) {
    return html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
}

export async function searchAddress(query) {
    const term = query.trim();

    if (!term) return 'Please provide an address to search. Example: @ask 1600 Gest St';

    const { data, error } = await supabase
        .from('delivery_locations')
        .select('*')
        .ilike('address', `%${term}%`)
        .limit(1)
        .single();

    if (error || !data) {
        return `Address not found for: "${term}"`;
    }

    const lines = [];

    lines.push(`📍 *${data.address}*`);

    if (data.location) {
        lines.push(`📌 Region: ${data.location}`);
    }

    // Extract plain text from content blocks
    if (Array.isArray(data.content) && data.content.length > 0) {
        const textBlocks = data.content.filter(b => b.type === 'text' && b.data);
        if (textBlocks.length > 0) {
            lines.push('');
            textBlocks.forEach(block => {
                const plain = toPlainText(block.data);
                if (plain) lines.push(plain);
            });
        }
    }

    // Detail page link
    lines.push('');
    lines.push(`🔗 ${APP_BASE_URL}/detail.html?id=${data.id}`);

    return lines.join('\n');
}
