/**
 * Policy pages that share one layout: returns, shipping and delivery, cookies, grievance.
 *
 * Like the terms, the privacy policy and the refund policy, this wording is a draft written by
 * the build team to show the shape of each page. It is not legal advice and it is not the client's
 * policy. The client replaces it here, and the standing "placeholder" notice on every page
 * disappears when PLACEHOLDER in src/content/legal.js is set to false.
 */
export const POLICIES = {
  returns: {
    title: 'Returns Policy',
    eyebrow: 'Goods & Disputes',
    subtitle: 'Not dated and not yet in force. The wording on this page is a pre-launch draft and will be replaced by the published policy before the platform opens to trade.',
    intro:
      'What happens when goods arrive damaged, short, or different from the listing, and how a return is recorded on the platform.',
    sections: [
      {
        id: 'when-a-return-is-possible',
        heading: '1. When a Return Is Possible',
        body: [
          'A return can be asked for when the goods are damaged in transit, fewer units arrive than the order states, or what arrived is materially different from the listing description and condition.',
          'The buyer records it from the order itself, so the order, the listing, the quantity and both parties are attached to the request automatically.',
        ],
      },
      {
        id: 'how-to-raise-it',
        heading: '2. How to Raise It',
        body: [
          'Open the order, choose to raise a dispute, describe what arrived and what was expected, and attach photos or documents. The platform team reviews both sides and records a resolution on the order.',
          'Until the dispute is resolved the money stays where it is: the seller is not paid out while a case is open.',
        ],
      },
      {
        id: 'outcomes',
        heading: '3. Possible Outcomes',
        body: [
          'The resolution recorded on the order decides the money: refunded to the buyer, released to the seller, or held for a further decision. The order shows the dispute, its notes and its outcome.',
          'Replacement, partial refund and return-at-seller-cost are commercial arrangements between the parties; the platform records the decision, it does not impose one.',
        ],
      },
      {
        id: 'return-shipping',
        heading: '4. Who Pays Return Freight',
        body: [
          'Return freight is part of the dispute decision and is set by the platform\'s policy. This draft does not fix it, and the platform does not silently charge either side.',
        ],
      },
    ],
  },

  shipping: {
    title: 'Shipping and Delivery Policy',
    eyebrow: 'Logistics',
    subtitle: 'Not dated and not yet in force. The wording on this page is a pre-launch draft and will be replaced by the published policy before the platform opens to trade.',
    intro:
      'How goods move from the seller to the buyer, what the platform records, and who is responsible at each step.',
    sections: [
      {
        id: 'who-ships',
        heading: '1. Who Ships',
        body: [
          'The seller dispatches the goods. The buyer gives a delivery address when accepting an offer or placing an order, and that address is stored on the order.',
          'The seller records dispatch with a carrier and a tracking number on the order, and the buyer confirms delivery. The money is released only after that confirmation.',
        ],
      },
      {
        id: 'what-is-tracked',
        heading: '2. What the Platform Records',
        body: [
          'Each order carries its status timeline: placed, dispatched, delivered, and any dispute raised against it, with the time of each change and who made it.',
          'The platform does not itself carry goods, and it does not quote freight inside an order. Freight terms between the parties are recorded on the order as a commercial note.',
        ],
      },
      {
        id: 'delivery-window',
        heading: '3. Delivery Window',
        body: [
          'The delivery window is agreed between the buyer and the seller for each deal. The platform\'s policy sets any platform-wide default; this draft does not invent one.',
        ],
      },
      {
        id: 'risk',
        heading: '4. Risk and Inspection',
        body: [
          'The buyer inspects the goods on arrival. If they are damaged, short, or not as described, the buyer refuses the delivery or raises a dispute from the order rather than confirming delivery.',
        ],
      },
    ],
  },

  cookies: {
    title: 'Cookie Policy',
    eyebrow: 'Data Protection',
    subtitle: 'Not dated and not yet in force. The wording on this page is a pre-launch draft and will be replaced by the published policy before the platform opens to trade.',
    intro: 'What this site stores on your device, and why.',
    sections: [
      {
        id: 'what-we-store',
        heading: '1. What Is Stored',
        body: [
          'A session cookie holds your signed-in session so you do not have to sign in on every page. It is set by the platform itself and is required for the account area to work.',
          'Your browser also keeps a small amount of local storage: the items in your cart and wishlist while you are signed out, and a note of whether you have already answered the cookie banner.',
        ],
      },
      {
        id: 'what-we-do-not-use',
        heading: '2. What Is Not Used',
        body: [
          'There is no advertising network, no third-party tracking pixel and no cross-site profiling on this platform.',
          'Images on listings may be served from a third-party image host, which receives the request for the image itself.',
        ],
      },
      {
        id: 'choices',
        heading: '3. Your Choice',
        body: [
          'The banner asks once. Declining leaves only the storage the account area needs to function; you can clear it at any time from your browser settings.',
        ],
      },
    ],
  },

  grievance: {
    title: 'Grievance Officer',
    eyebrow: 'Redressal',
    subtitle: 'Not dated and not yet in force. The grievance officer\'s name and contact are being finalised before launch; until this page names them, write to the team through the contact page and your complaint will be routed to the officer when the appointment is published.',
    intro:
      'Who to write to when something has gone wrong and the normal support route has not resolved it.',
    sections: [
      {
        id: 'who',
        heading: '1. Who the Officer Is',
        body: [
          'The Grievance Officer\'s name, postal address, email and telephone number are being finalised and will be published on this page before the platform opens to trade. Until then, write to the team through the contact page and your complaint will be routed to the officer once the appointment is published. We do not name a person here before that, because a complaint sent to the wrong place is worse than one sent to the team.',
        ],
      },
      {
        id: 'how-to-complain',
        heading: '2. How to Complain',
        body: [
          'Write to the platform at the published support address with the order number and what went wrong. Disputes raised from an order are recorded on the platform and reviewed by the team.',
          'If the response does not resolve it, the complaint goes to the Grievance Officer at the details published here.',
        ],
      },
      {
        id: 'timelines',
        heading: '3. Timelines',
        body: [
          'The acknowledgement and resolution windows are set by the platform\'s policy and by the applicable rules; this draft does not state a number it cannot stand behind.',
        ],
      },
    ],
  },
};

export default POLICIES;
