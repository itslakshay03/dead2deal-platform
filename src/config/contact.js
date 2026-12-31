/**
 * Every contact detail the site publishes, in one place.
 *
 * The platform has one real address today. Support, legal, grievance and escrow all reach the
 * same inbox, so they are the same value here rather than four look-alike strings that drift
 * apart. When the client's domain exists, changing this object changes the footer, the contact
 * page, the terms and the privacy policy in one edit.
 *
 * There is deliberately no phone number: the platform has not published one, and a masked
 * number ("+91 98100 XXXXX") reads as a real number that nobody answers.
 */
export const CONTACT = {
  email: 'dead2deal.platform@gmail.com',
  phones: [],
};

/** A mailto link for the one address, optionally with a subject that names the desk. */
export const mailto = (subject) =>
  subject ? `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}` : `mailto:${CONTACT.email}`;

export default CONTACT;
