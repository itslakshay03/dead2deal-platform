/**
 * One switch for the "this catalogue contains sample data" notices.
 *
 * The platform ships with a seed catalogue so the marketplace is not empty in a demo. Saying
 * so is the honest thing to do, and it has to be one line of code to remove once the seed is
 * replaced with real listings: flip SAMPLE_DATA_NOTICE.enabled to false and both notices
 * disappear (marketplace and admin inventory).
 *
 * It is a page-level notice, never a label on a listing: listings created by real accounts,
 * including the QA accounts, are not sample data and must not be marked as such.
 */
export const SAMPLE_DATA_NOTICE = {
  enabled: true,
  marketplace:
    'This catalogue includes sample listings created to demonstrate the platform. They appear alongside real listings.',
  admin:
    'This inventory includes sample listings created to demonstrate the platform. Listings from real seller accounts are not marked.',
};

export default SAMPLE_DATA_NOTICE;
