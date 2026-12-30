import type { Valores, Conteudo } from './tipos';

export const en = (v: Valores): Conteudo => ({
  documentos: {
    termos: {
      titulo: 'Terms of use',
      seccoes: [
        { titulo: '1. What Billet is', paragrafos: [
          'Billet is a digital ticket sales and management platform. Events are created and run by organisers, who are responsible for the programme, venue, safety and compliance with the law. Billet sells tickets on their behalf and does not organise the events.',
          'By creating an account or making a purchase you accept these terms, the Privacy policy and the Refund policy.',
        ] },
        { titulo: '2. Account', paragrafos: [
          'To buy or sell you need an account with a confirmed email and the legal capacity to enter into contracts. Your details must be true and up to date.',
          'You are responsible for keeping your password safe and for what is done with your account. Tell us if you suspect unauthorised use.',
        ] },
        { titulo: '3. Purchase and payment', paragrafos: [
          `Prices are shown in kwanzas. When you start a purchase the seats are held for a limited time: ${v.express} minutes for Multicaixa Express and ${v.referencia} minutes for payment by reference.`,
          'Tickets are issued only after payment is confirmed. If payment arrives late and no seats are left, the amount is refunded.',
        ] },
        { titulo: '4. Tickets', paragrafos: [
          'Each ticket has a unique QR code. Keep it as you would keep cash: whoever presents it first may get in. Each ticket allows one entry on each session day of the event.',
          'You can transfer a ticket to another account. The old code stops working and the recipient does not inherit the right to a refund for changes to the event.',
          'Forging or duplicating tickets, or reselling them deceptively, is forbidden. Billet may cancel tickets in case of fraud.',
        ] },
        { titulo: '5. Acceptable use', paragrafos: [
          'You may not use the platform for unlawful purposes, publish content that is not yours, offensive or misleading, or try to bypass the system’s security. Billet may refuse or remove content and suspend accounts that break these terms.',
        ] },
        { titulo: '6. Liability', paragrafos: [
          'The organiser is responsible for holding the event. Billet is responsible for the operation of sales and tickets, within the limits allowed by law. Nothing in these terms removes rights the law gives consumers.',
        ] },
        { titulo: '7. Changes and applicable law', paragrafos: [
          'We may update these terms. The version accepted at each registration and purchase is recorded. Angolan law applies and the courts of Luanda have jurisdiction, without prejudice to consumer rights.',
        ] },
      ],
    },
    privacidade: {
      titulo: 'Privacy policy',
      seccoes: [
        { titulo: '1. What we collect', paragrafos: [
          'Account: name, email, phone, language and password (stored only in an encrypted, irreversible form).',
          'Purchases: orders, tickets, payments and event entries. We do not store card details.',
          'Organisers, influencers and venues: profile or event details, photos and, for payouts, the IBAN.',
          'Technical data: IP address (to limit abuse) and page performance measurements that do not identify the visitor.',
        ] },
        { titulo: '2. Why we use it', paragrafos: [
          'To create your account, sell and check tickets, pay organisers, email you about your transactions, prevent fraud and meet legal obligations. We do not sell your data.',
        ] },
        { titulo: '3. Who it is shared with', paragrafos: [
          'An event’s organiser sees the data needed to manage sales and entry. A venue’s contacts are shown to users with a confirmed account.',
          'We use service providers for hosting (Vercel), database (Neon), images and videos (Cloudinary), email (Brevo) and payment processing. Some may process data outside Angola.',
        ] },
        { titulo: '4. How long we keep it', paragrafos: [
          'While the account exists. When you delete it, personal data is erased or anonymised; sales and payment records are kept for the period the law requires.',
        ] },
        { titulo: '5. Your rights', paragrafos: [
          'Under Law no. 22/11 on Personal Data Protection you may access, correct, delete and object to the processing of your data. In “My account” you can change your details, download them and delete the account. For other requests, contact us. You may also complain to the Data Protection Agency.',
        ] },
        { titulo: '6. Cookies and browser storage', paragrafos: [
          'We use one cookie to keep you signed in and another for your chosen language. Your basket and favourites are stored in your browser. We do not use advertising cookies.',
        ] },
      ],
    },
    reembolsos: {
      titulo: 'Refund and cancellation policy',
      seccoes: [
        { titulo: '1. Cancelled event', paragrafos: [
          'If an event is cancelled, the tickets are voided, you are told by email and the amount paid is recorded for refund without you having to ask.',
        ] },
        { titulo: '2. Change of date or venue', paragrafos: [
          'If the date or venue changes after your purchase, you can keep the ticket or ask for a refund in “My tickets”, as long as the ticket has not been used or transferred.',
        ] },
        { titulo: '3. Other situations', paragrafos: [
          'Apart from these cases, and duplicate or late payments (which are returned), tickets are not refunded, without prejudice to rights the law gives consumers.',
        ] },
        { titulo: '4. How it works', paragrafos: [
          'The price paid for the ticket is returned. Timing and method depend on how you paid; Billet emails you when the refund is made. If you do not receive it, contact us.',
        ] },
      ],
    },
    organizadores: {
      titulo: 'Conditions for organisers',
      seccoes: [
        { titulo: '1. Your event', paragrafos: [
          'You confirm that you may hold the event, have the necessary permits and licences and the right to use the text and images you publish. Events are reviewed before publication, and certain changes are reviewed again.',
        ] },
        { titulo: '2. Commission and payout', paragrafos: [
          `Billet keeps ${v.comissao}% of each ticket sold. The rest is transferred to the IBAN you give after the event ends and your identity is confirmed. Refunds are deducted from the amount to transfer.`,
          'Taxes on your income are your responsibility.',
        ] },
        { titulo: '3. Cancellations and buyers', paragrafos: [
          'If you cancel or change the event you must do it on the platform, so buyers are told and refunded. You are answerable to them for holding the event.',
          'Buyers’ data may only be used to manage the event.',
        ] },
      ],
    },
    influenciadores: {
      titulo: 'Conditions for influencers',
      seccoes: [
        { titulo: '1. Profile', paragrafos: [
          'Your profile is reviewed before publication. Name, description, followers and social accounts must be true, and images yours or authorised.',
        ] },
        { titulo: '2. Campaigns and fees', paragrafos: [
          `You may accept, decline or negotiate each proposal. Billet keeps ${v.comissaoCache}% of the agreed fee. The rest is paid after the campaign has been paid for and approved. If the campaign is refused, the advertiser is refunded.`,
        ] },
        { titulo: '3. Posts', paragrafos: [
          'You must deliver what was agreed, label posts as advertising and comply with the law.',
        ] },
      ],
    },
    espacos: {
      titulo: 'Conditions for event venues',
      seccoes: [
        { titulo: '1. Listing', paragrafos: [
          'Listing is free and reviewed before publication. You confirm that you may rent out the venue, that the information is true and that you may use the photos.',
        ] },
        { titulo: '2. Contacts and contracts', paragrafos: [
          'The contacts you give are shown to users with a confirmed account. Billet only puts the parties in touch: price, contract and payment for the venue are agreed directly between them.',
        ] },
      ],
    },
  },
  perguntas: [
    { pergunta: 'Do I need an account to buy?', resposta: 'Yes. Create the account, confirm your email with the link we send, and you can buy.' },
    { pergunta: 'How can I pay?', resposta: `With Multicaixa Express or by reference. A reference can be paid at an ATM, in Multicaixa Express or by internet banking, within ${v.referencia} minutes.` },
    { pergunta: 'Where are my tickets?', resposta: 'Under “My tickets” in the account menu, and in the email sent after payment.' },
    { pergunta: 'Do I need to print the ticket?', resposta: 'No. Just show the QR code on your phone.' },
    { pergunta: 'Can I give my ticket to someone else?', resposta: 'Yes. In “My tickets”, choose transfer and enter the email of the recipient’s account.' },
    { pergunta: 'Can I get my money back?', resposta: 'If the event is cancelled the refund is automatic. If the date or venue changes, you can ask for it in “My tickets”. See the Refund policy.' },
    { pergunta: 'How do I sell tickets for my event?', resposta: 'Sign in, choose “Sell tickets”, fill in the event details and wait for approval.' },
    { pergunta: 'What does it cost to sell on Billet?', resposta: `Billet keeps ${v.comissao}% of each ticket sold. The rest is transferred after the event.` },
    { pergunta: 'I forgot my password. What now?', resposta: 'On the sign-in page, choose “Forgot your password?” and follow the link we email you.' },
    { pergunta: 'How do I delete my account?', resposta: 'In “My account”, under Privacy. It isn’t possible while events, tickets, refunds or money are pending.' },
  ],
});
