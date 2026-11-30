export function cleanPhilippineMobile(value) {
    const raw = String(value ?? '').replace(/[^0-9+]/g, '');
    const digits = raw.replace(/\+/g, '');
    return raw.startsWith('+') ? '+' + digits.slice(0, 12) : digits.slice(0, 12);
}

export function normalizePhilippineMobile(value) {
    const text = String(value ?? '').trim().replace(/[\s()-]/g, '');
    if (/^09\d{9}$/.test(text)) return '+63' + text.slice(1);
    if (/^\+?639\d{9}$/.test(text)) return '+' + text.replace(/^\+/, '');
    return null;
}
