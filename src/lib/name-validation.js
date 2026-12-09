// Remove unsupported characters from name fields.
export function cleanName(value = "") {
    return value.replace(/[^\p{L}\p{M} .'\u2019-]/gu, "");
}

// Validate names before submitting or saving.
export function isValidName(value = "") {
    const name = value.trim();

    return (
        /\p{L}/u.test(name) &&
        /^[\p{L}\p{M} .'\u2019-]+$/u.test(name)
    );
}