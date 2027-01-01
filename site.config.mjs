// Settings for the site. After changing anything here: node build.mjs, commit, push.
export default {
  // Where the site lives. For a custom domain, use its address and base '/'.
  origin: 'https://aanyatsharma.github.io',
  base: '/medalarm-site/',

  // Set to true on the day Doscipline 1.0 is released, after every row in the
  // app repo's docs/legal/REVIEW_NOTES.md section 1 is true.
  released: false,

  // Security notices page. Update asOf whenever you check it.
  securityAsOf: 'December 27, 2026',

  // Newest first. Notices with active: true also appear on the home page.
  // Keep a notice active for at least 90 days. Never include user data.
  // Example: { date: 'January 5, 2027', title: 'Short title', text: ['First paragraph.', 'Second paragraph.'], active: true }
  securityNotices: [],
}
