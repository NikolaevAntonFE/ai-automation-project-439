export const mergeContacts = (records) => {
  const contacts = new Map();
  let discardedRecords = 0;
  for (const record of records) {
    if (record.phone === '' && record.email === '') {
      discardedRecords += 1;
      continue;
    }
    const key = record.phone ? `phone:${record.phone}` : `email:${record.email}`;
    if (!contacts.has(key)) contacts.set(key, { name: '', phone: '', email: '', sources: [] });
    const contact = contacts.get(key);
    for (const field of ['name', 'phone', 'email']) contact[field] = contact[field] || record[field];
    if (!contact.sources.includes(record.source)) contact.sources.push(record.source);
  }
  return { contacts: [...contacts.values()], discardedRecords };
};
