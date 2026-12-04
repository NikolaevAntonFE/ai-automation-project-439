const placeholders = ['-', '—', 'n/a', 'null'];

export const cleanValue = (value) => {
  const text = String(value ?? '').trim();
  return placeholders.includes(text.toLowerCase()) ? '' : text;
};

export const normalizePhone = (value) => {
  const digits = [...value].filter((char) => '0123456789'.includes(char)).join('');
  if (digits.length === 10) return `7${digits}`;
  if (digits.length === 11) return `7${digits.slice(1)}`;
  return '';
};

export const normalizeEmail = (value) => {
  const email = value.trim().toLowerCase();
  const parts = email.split('@');
  return parts.length === 2 && parts.every((part) => part !== '') ? email : '';
};

export const normalizeName = (value) => cleanValue(value).split(/\s+/).filter(Boolean)
  .map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase()).join(' ');

export const normalizeContacts = (records) => {
  const invalidValues = [];
  const contacts = records.map((record) => {
    const contact = { ...record, name: normalizeName(record.name) };
    for (const [field, normalize] of [['phone', normalizePhone], ['email', normalizeEmail]]) {
      const value = cleanValue(record[field]);
      contact[field] = value === '' ? '' : normalize(value);
      if (value !== '' && contact[field] === '') invalidValues.push({ source: record.source, field, value });
    }
    return contact;
  });
  return { contacts, invalidValues };
};
