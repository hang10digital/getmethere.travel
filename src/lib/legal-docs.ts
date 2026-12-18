/**
 * The legal pages (/legal and /legal/<id>): privacy, terms, cookies, affiliate disclosure, AI and credits,
 * payments and refunds, and community rules. Written for what the app does today; when a feature changes
 * what we collect, who we send it to or what people pay for, fix the matching section here.
 *
 * Not reviewed by a lawyer (Mark chose to publish as is, 2026-12-18). `LEGAL_DRAFT` shows a draft banner on every page;
 * `OPEN_QUESTIONS` lists what a lawyer would want to check, if one reviews them later.
 *
 * Pure data (no app imports).
 */

export const LEGAL_DRAFT = false;

/** The date shown as "Last updated" on every page. Change it when the words change. */
export const LEGAL_UPDATED = '2026-12-18';

/** Who runs the site, as named in the documents. */
export const OPERATOR = 'Hang 10 Digital LLC, San Diego, California, USA';

export const LEGAL_EMAIL = 'hello@getmethere.travel';

/**
 * A section: a heading and paragraphs. A paragraph starting with "• " is a bullet. Text in [[label|/path]]
 * becomes a link to that page on the site.
 */
export type LegalSection = { heading: string; body: string[] };

export type LegalDoc = {
  id: string;
  title: string;
  /** One line for the index and the page description. */
  summary: string;
  /** "The short version": three to five plain lines at the top. */
  short: string[];
  sections: LegalSection[];
};

const contact = `Questions? Write to us through [[Help & support|/support]] or email ${LEGAL_EMAIL}.`;

export const LEGAL_DOCS: LegalDoc[] = [
  {
    id: 'privacy',
    title: 'Privacy policy',
    summary: 'What we collect, why, who helps us run the app, and the choices you have.',
    short: [
      'We collect what you give us (your account, trips, plans and files) and a little about how the app is used, so the app works.',
      'We don’t sell your personal information and we don’t show ads that follow you around.',
      'Trips, profiles and documents are private unless you choose to share them. Travel documents are encrypted and never public.',
      'You can download your data or delete your account at any time from Settings → Account.',
    ],
    sections: [
      {
        heading: 'Who we are',
        body: [
          `getmethere.travel (“getmethere”, “we”, “us”) is a travel planning app run by ${OPERATOR}. This policy covers the website, the apps and the emails we send.`,
          'When you plan a trip with friends, the people you invite can see that trip. When you make something public, anyone can see it. Everything else stays between you and us.',
        ],
      },
      {
        heading: 'What we collect',
        body: [
          'Things you give us:',
          '• Account details: your name, email address and password (stored by our sign-in provider, never in plain text).',
          '• Profile details you choose to add: photo, cover photo, username, home city and airport, bio, Instagram handle, travel style, family members you add to trips.',
          '• Trips and plans: places, dates, flights, stays, notes, prices, to-dos, votes, polls, chat messages, files and tickets you upload, and booking emails you forward to us.',
          '• Travel information: your nationality (used only to check entry rules for your trips), travel documents and membership numbers you save, and points programs and cards in your Wallet.',
          '• Things you post for others: votes, comments, questions and answers, lists, sample days and public trips.',
          '• Messages to support and to travel friends.',
          '• Payment records, once payments are switched on: which plan or credit pack you bought, when and for how much. Card details are handled by the payment provider (Apple or Stripe), not by us.',
          'Things we collect as you use the app:',
          '• Basic activity: pages and features used, searches, clicks on booking links, and errors, tied to your account when you are signed in. We use this to run, fix and improve the app and to count how features are used.',
          '• Device and connection details your browser or phone sends with every request, such as IP address, browser type and language. Our hosting provider keeps these in short-lived logs.',
          '• Notification settings, including a web push token if you turn on alerts in your browser.',
          'Things we get from others:',
          '• When a friend adds you to a trip or invites you by email, we receive what they entered about you.',
          '• Public information about places, airports, airlines and events from sources such as Wikidata, Wikipedia, OpenStreetMap and Google Places.',
        ],
      },
      {
        heading: 'How we use it',
        body: [
          '• To run the app: save your trips, show them to the people you share them with, send the emails and alerts you ask for.',
          '• To do the work you ask for: look up flights, check entry rules for your nationality, read a ticket or booking email, draft a trip with AI, convert currencies, find prices.',
          '• To keep the app safe: stop fake accounts, spam, scraping and abuse of AI features, and enforce our [[Terms|/legal/terms]] and [[Community rules|/legal/community]].',
          '• To understand what works and improve it, mostly from counts and totals rather than looking at any one person.',
          '• To talk to you about your account, answer support requests and, if you agree, send updates about the app. You can turn off non-essential emails in Settings → Notifications.',
          '• To meet legal duties, such as keeping payment records.',
          'Where privacy law asks for a legal basis (for example in the EU and UK), we rely on: carrying out our agreement with you (running the app), our legitimate interests (keeping it safe, improving it), your consent (optional emails, push notifications, reading your forwarded emails), and legal obligations.',
        ],
      },
      {
        heading: 'Who helps us run the app',
        body: [
          'We use other companies to host the app and do certain jobs. They get only what the job needs and may use it only to do that job for us. Today they include:',
          '• Supabase: our database, file storage and sign-in.',
          '• Vercel: hosting for the website and our server code, including request logs.',
          '• Resend: sending emails and receiving the booking emails you forward to us.',
          '• Anthropic: the AI that drafts trips, answers questions and reads tickets and booking emails you send it.',
          '• OpenAI or Groq: turning your voice into text when you use the microphone.',
          '• Google Places: details, photos and reviews of places when you open or search for them.',
          '• AeroDataBox: looking up flights by flight number and flight status.',
          '• Flight and hotel price partners (such as Travelpayouts, Ignav and Stay22): prices for the routes and places you search. We send the search (places and dates), not your name or email.',
          '• Map and data services such as OpenStreetMap, Open-Meteo, currency rate services and the US State Department travel advisory feed. We send places or coordinates, not who you are.',
          '• Cloudflare Turnstile (when switched on): checking that sign-ups come from people, not bots.',
          '• Payment providers, once payments are switched on: Apple for purchases in the iPhone app, and Stripe on the web.',
          '• Email and customer support tools we use to answer you.',
          '• Analytics and advertising (on the website, when switched on): Google Analytics and Google Tag Manager to see how the site is used, and the Meta Pixel to measure our ads on Facebook and Instagram. Where we show a cookie banner, they only load if you press Accept. They see pages you visit on our site and events like signing up or tapping a booking link, never your trips, messages or email address.',
          'We may also share information if the law requires it, to protect people’s safety or our rights, or as part of a sale or merger of the business (in which case this policy keeps applying to your data).',
        ],
      },
      {
        heading: 'Booking links and partners',
        body: [
          'When you tap a link to book a flight, hotel, ticket or car, you leave getmethere and go to that partner’s site. What you do there is covered by their privacy policy, not ours. The link tells them the click came from us so we can be paid a commission; it does not include your name or email. See our [[Affiliate disclosure|/legal/affiliates]].',
        ],
      },
      {
        heading: 'We don’t sell your information',
        body: [
          'We don’t sell your personal information for money. On the website, we may use Google Analytics and the Meta Pixel to understand visits and measure our own ads; Google and Meta can use what they collect under their own policies. Where we show a cookie banner they only load if you accept, and you can change your answer from “Cookie choices” at the bottom of any page. See [[Cookies and local storage|/legal/cookies]].',
        ],
      },
      {
        heading: 'What other people can see',
        body: [
          '• Your trips are private to you and the people you invite, unless you make a trip public or share its link.',
          '• Your profile shows what your privacy settings allow (Settings → Profile). You choose whether it is public, visible to travel friends, or private.',
          '• Votes, questions, answers, lists and public trips show your name and photo next to them.',
          '• Your nationality, travel documents, membership numbers, Wallet and email address are never shown to other travellers.',
          '• Trip members see what you add to a shared trip, including your share of costs and your messages in its chat.',
        ],
      },
      {
        heading: 'Travel documents and sensitive details',
        body: [
          'We don’t ask for photos or scans of passports or ID, and the app is not built to keep them. Passport and document details you type in are stored encrypted, are visible only to you, and are never copied into shared trips. Please don’t upload pictures of ID cards as trip files.',
          'Your nationality is private and used only to work out entry rules for your trips.',
        ],
      },
      {
        heading: 'AI features',
        body: [
          'When you use an AI feature, what you send it (your question, the trip it is about, a ticket or email you ask it to read) is sent to our AI provider to produce the answer. Our provider does not use it to train its models under our agreement. We keep a log of AI use (what feature, how much it cost) to run credits and stop abuse. More in [[AI features and Travel credits|/legal/ai]].',
        ],
      },
      {
        heading: 'How long we keep it',
        body: [
          'We keep your account and trips while your account is open. When you delete your account, we delete your profile, trips you own, files and personal settings. Things you posted for others, like votes or answers, are deleted or made anonymous. Copies in backups are removed as the backups expire.',
          'Some records we keep longer when the law asks us to (for example payment records for tax) or to deal with abuse or a dispute.',
          'Server logs are kept for a short time by our hosting provider.',
        ],
      },
      {
        heading: 'Your choices and rights',
        body: [
          '• See and change your details in Settings at any time.',
          '• Download a copy of your data: Settings → Account → Download my data.',
          '• Delete your account: Settings → Account → Delete my account.',
          '• Turn emails and push notifications on or off: Settings → Notifications.',
          '• Ask us anything about your data, or ask us to correct, delete or stop using it, through [[Help & support|/support]].',
          'Depending on where you live (for example California, the EU, the UK, Canada or Australia), you may have legal rights to access, correct, delete or move your data, to object to or limit how we use it, and to complain to your data protection authority. We give these rights to everyone, wherever they live, and we won’t treat you differently for using them.',
          'California residents: we don’t sell or “share” personal information as those words are used in California law, and we don’t use sensitive personal information to infer things about you.',
        ],
      },
      {
        heading: 'Security',
        body: [
          'We use encrypted connections, access rules in our database so people only see what they are allowed to, encryption for travel documents, and limits on who on our side can see account data. No system is perfectly secure; if something goes wrong that affects your data, we will tell you as the law requires.',
        ],
      },
      {
        heading: 'Where your data is kept',
        body: [
          'We are based in the United States and our service providers may store and process data in the US and other countries. When we move personal data out of the EU, UK or Switzerland, we rely on the legal safeguards those places require, such as standard contractual clauses.',
        ],
      },
      {
        heading: 'Children',
        body: [
          'getmethere is not for children under 13, and we don’t knowingly collect their personal information. A parent can add a child to a family trip as a family member (a name and age, no account). If you think a child under 13 has made an account, tell us and we will delete it.',
        ],
      },
      {
        heading: 'Changes',
        body: [
          'When we change this policy, we update the date at the top. If a change matters, we will tell you in the app or by email before it takes effect.',
        ],
      },
      { heading: 'Contact', body: [contact] },
    ],
  },

  {
    id: 'terms',
    title: 'Terms of service',
    summary: 'The agreement between you and getmethere when you use the app.',
    short: [
      'Use getmethere to plan and share real travel, and be decent to other people on it.',
      'You own what you add. You let us store and show it so the app works.',
      'We help you plan and find bookings, but we are not the airline, hotel or travel agent. Check important details with them.',
      'Paid plans and credits follow our [[Payments and refunds|/legal/payments]] terms.',
    ],
    sections: [
      {
        heading: 'Agreeing to these terms',
        body: [
          `These terms are an agreement between you and ${OPERATOR} (“getmethere”, “we”). By creating an account or using the app you agree to them, and to our [[Privacy policy|/legal/privacy]], [[Community rules|/legal/community]] and the other policies linked from [[Legal|/legal]]. If you don’t agree, please don’t use the app.`,
          'You must be at least 13 to make an account. If you are under 18, or under the age of majority where you live, a parent or guardian must agree to these terms for you.',
        ],
      },
      {
        heading: 'Your account',
        body: [
          'Give us accurate details and keep your password safe. One person, one account. You are responsible for what happens on your account. Tell us straight away if you think someone else is using it.',
          'Don’t make accounts automatically, in bulk, or to get around a limit or a ban.',
        ],
      },
      {
        heading: 'What getmethere is, and isn’t',
        body: [
          'getmethere helps you plan trips, keep bookings together, travel with others and find places, flights and hotels. We are not an airline, hotel, tour operator or travel agency, and we don’t sell travel ourselves. When you book through a link, your booking is with that company, on their terms.',
          'Prices, schedules, opening hours, entry rules, visa and passport requirements, lounge access, award charts, card offers and other travel information change often and come from many sources. We work to keep them right but can’t promise they are complete, current or correct. Always check with the airline, hotel, government or provider before you rely on them, especially for entry and visa rules.',
          'AI features can make mistakes. Check AI-made plans, times and facts before you book or travel. See [[AI features and Travel credits|/legal/ai]].',
          'Flight status and alerts may arrive late or not at all. Don’t rely on them alone to catch a flight.',
        ],
      },
      {
        heading: 'Your content',
        body: [
          'You keep ownership of what you add: trips, notes, photos, files, votes, questions, answers and lists (“your content”).',
          'You give us a worldwide, non-exclusive, royalty-free licence to host, store, copy, process, display and share your content as needed to run, improve and promote the app, and in the ways you choose (for example, showing a public trip to everyone, or a shared trip to its members). For content you make public, this includes showing it in search results, on city and place pages and in previews when someone shares a link. The licence ends when you delete the content or your account, except where it has been shared with others who kept a copy (such as a trip you were a member of), or where we must keep it by law.',
          'When you copy a public trip or plan into your own trip, you get your own copy to change; the original author keeps theirs.',
          'You confirm you have the right to post what you post, and that it follows our [[Community rules|/legal/community]].',
        ],
      },
      {
        heading: 'Our content',
        body: [
          'The app, its design, code, written guides and our own text and pictures belong to us or the people who license them to us. Some photos and data come from others under their own licences (such as Wikimedia Commons, Wikidata and OpenStreetMap), shown with credit where they ask for it. You may use the app for your own travel. Don’t copy, scrape or resell our content or data in bulk.',
        ],
      },
      {
        heading: 'Fair use of the app',
        body: [
          'Don’t:',
          '• break the law, or use the app to harm, harass or deceive anyone;',
          '• scrape, crawl or download the app’s data in bulk, or use bots, except search engines following our robots.txt;',
          '• try to get around plan limits, credit charges, rate limits or security, or get into accounts or data that aren’t yours;',
          '• use the AI features for anything other than travel, or to make spam or harmful content;',
          '• upload viruses or anything meant to break the app;',
          '• post fake votes, reviews or accounts, or pay for or sell votes;',
          '• use getmethere to send spam or unwanted marketing.',
        ],
      },
      {
        heading: 'Plans, credits and payments',
        body: [
          'Some features need a paid plan or Travel credits. What each plan includes is on the [[Pricing|/pricing]] page. Prices, plan contents, renewals, cancellations and refunds are covered in [[Payments and refunds|/legal/payments]], which is part of these terms.',
        ],
      },
      {
        heading: 'Business and planner accounts',
        body: [
          'If you claim a business listing or use a planner account, you also confirm you are allowed to act for that business, and that what you post about it is true. Featured spots can be paid for; votes and rankings can’t. We may remove a claim or listing that is misleading.',
        ],
      },
      {
        heading: 'Other companies’ services',
        body: [
          'The app links to and uses services from other companies (airlines, hotels, booking sites, maps, payment providers). We aren’t responsible for their sites, services or terms. Purchases in the iPhone app are also subject to Apple’s terms.',
        ],
      },
      {
        heading: 'Ending or pausing an account',
        body: [
          'You can delete your account at any time in Settings → Account.',
          'We may limit, pause or close an account that breaks these terms, puts others at risk, or that we must close by law. Where it is fair and safe to, we will tell you why and give you a chance to save your data. If we close an account for no fault of yours, we will refund the unused part of a paid plan.',
          'We may change or stop features. If we stop the whole service, we will give you notice and a chance to download your data.',
        ],
      },
      {
        heading: 'Disclaimers',
        body: [
          'We work hard to make getmethere useful and reliable, but we provide it “as is” and “as available”. To the extent the law allows, we make no promises about it beyond those in these terms, including that it will always be available, error-free, or right for a particular purpose.',
          'Nothing in these terms limits rights you have under consumer protection laws that can’t be changed by contract.',
        ],
      },
      {
        heading: 'Limit of liability',
        body: [
          'To the extent the law allows, we are not liable for indirect or consequential losses, or for missed flights, bookings, connections, entry refusals or other travel losses that come from relying on information in the app. Our total liability to you for any claim about the app is limited to the greater of what you paid us in the 12 months before the claim, or US$50.',
          'Some places don’t allow these limits, so they may not apply to you.',
        ],
      },
      {
        heading: 'Disputes',
        body: [
          'If you have a problem, please contact us first through [[Help & support|/support]]; most things can be fixed quickly.',
          'These terms are governed by the laws of the State of California, USA, without regard to its conflict-of-law rules. Disputes will be heard in the state or federal courts in San Diego County, California, unless the law where you live gives you the right to bring a claim in your local courts.',
        ],
      },
      {
        heading: 'Changes to these terms',
        body: [
          'We may update these terms as the app changes. We will update the date at the top, and for changes that matter we will tell you in the app or by email before they take effect. If you keep using the app after that, the new terms apply.',
        ],
      },
      { heading: 'Contact', body: [contact] },
    ],
  },

  {
    id: 'cookies',
    title: 'Cookies and local storage',
    summary: 'What getmethere stores in your browser, and the analytics and ad cookies you can say no to.',
    short: [
      'We only store what the app needs to work: keeping you signed in, your settings, and small caches that make pages faster.',
      'On the website we may use analytics and advertising cookies (Google Analytics, Google Tag Manager, Meta Pixel). You can say no on the cookie banner, or later from “Cookie choices”.',
      'Partner sites you visit through booking links set their own cookies there.',
    ],
    sections: [
      {
        heading: 'What we store',
        body: [
          'Instead of cookies, the website mostly uses your browser’s local storage, which is similar but stays on your device and isn’t sent with every request. On the phone apps the same things are kept in the app’s storage. We use it for:',
          '• Staying signed in: the sign-in session from Supabase, our sign-in provider.',
          '• Your settings: theme, date and time format, units, currency, default views, and things you’ve closed or folded so they stay that way.',
          '• Picking up where you left off: an action you started before signing in, a trip invite you opened, recent searches.',
          '• Speed: small copies of place photos, map positions, currency rates and site content, so pages load faster and we make fewer requests.',
          'These are all needed for the app to work as you’d expect, so we don’t ask for consent first. You can clear them any time in your browser settings; you’ll be signed out and settings will go back to their defaults.',
        ],
      },
      {
        heading: 'Analytics and advertising cookies',
        body: [
          'On the website (not the phone apps) we may use Google Analytics and Google Tag Manager to see which pages are used, and the Meta Pixel to measure our ads on Facebook and Instagram. These set cookies, and Google and Meta can link them to what they know about you under their own policies.',
          'When we show a cookie banner, none of these load until you press Accept, and “No thanks” keeps everything working. To change your answer later, use “Cookie choices” at the bottom of any page.',
          'We also count how the app is used with our own records, tied to your account when you are signed in (see the [[Privacy policy|/legal/privacy]]).',
        ],
      },
      {
        heading: 'Other services',
        body: [
          '• Maps: map tiles come from OpenStreetMap servers, which see your IP address when they send the tiles.',
          '• Photos: some pictures load from Wikimedia, Unsplash, Pexels or Google, which see your IP address when they send them.',
          '• Bot check: when it is switched on, Cloudflare Turnstile on the sign-in page may store data needed to tell people from bots.',
          '• Payments: Stripe may set cookies on its checkout pages, to prevent fraud.',
          '• Booking links: when you follow a link to an airline, hotel, ticket or car site, that site and the affiliate network that tracks the click may set cookies so the booking is credited to us. See the [[Affiliate disclosure|/legal/affiliates]].',
        ],
      },
      {
        heading: 'Changes',
        body: [
          'If we add other cookies that aren’t needed for the app to work, we will update this page and ask for your consent first where the law requires it.',
          contact,
        ],
      },
    ],
  },

  {
    id: 'affiliates',
    title: 'Affiliate disclosure',
    summary: 'How getmethere makes money from booking links, and what that does and doesn’t change.',
    short: [
      'Some links to book flights, hotels, tickets, cars and credit cards, and to buy travel gear on Amazon, earn us a commission. It costs you nothing extra.',
      'Commissions never decide votes, rankings or what we write. Votes and rankings are never for sale.',
      'Businesses can pay for clearly marked Featured spots.',
    ],
    sections: [
      {
        heading: 'How we make money',
        body: [
          'getmethere is paid for in four ways: paid plans, Travel credits, commissions from booking links, and paid business listings. This page explains the last two.',
        ],
      },
      {
        heading: 'Booking links',
        body: [
          'When you tap a link to see prices or book (a flight, hotel, activity ticket, rental car or travel insurance), it may be an affiliate link. If you book, the company or network may pay us a commission. You pay the same price as you would going to them directly.',
          'We work with affiliate networks and partners such as Travelpayouts (including Aviasales), Stay22, Tiqets and car rental partners. The list changes as we join or leave programs.',
          'Your booking is with the company you book with, on their terms and prices. We don’t handle the booking or the payment, and we can’t change or cancel it for you.',
        ],
      },
      {
        heading: 'Amazon',
        body: [
          'As an Amazon Associate we earn from qualifying purchases. Some guides and tools have a “What we’d pack” box with a few products (plug adapters, power banks, luggage and the like) and a “Check price on Amazon” link. We only pick products with strong independent reviews, and each one links to a review. We don’t show Amazon prices; the price is whatever Amazon shows when you tap.',
        ],
      },
      {
        heading: 'Credit cards and points programs',
        body: [
          'Our card guides and rewards pages may in future include links to apply for credit cards that pay us if you are approved. When they do, the link will say so. We write card guides on what the card is worth to a traveller, and we include cards that don’t pay us. Card offers change; check the issuer’s terms before applying. We are not a bank or financial adviser.',
        ],
      },
      {
        heading: 'Featured businesses',
        body: [
          'Businesses can claim a free profile, and can pay for a business plan that adds booking links, stats and Featured spots. Featured spots are labelled “Featured” and rotate at random among paying businesses. Paying never changes votes, rankings or what other travellers see as most popular.',
        ],
      },
      {
        heading: 'What commissions don’t change',
        body: [
          '• Votes and rankings come from travellers. They are never for sale.',
          '• Our guides, sample days and AI answers aren’t written to favour partners that pay us.',
          '• We show places and options with no booking link when they are the better pick.',
        ],
      },
      { heading: 'Contact', body: [contact] },
    ],
  },

  {
    id: 'ai',
    title: 'AI features and Travel credits',
    summary: 'How the AI planner, trip assistant and Ask AI work, what they can get wrong, and how credits are used.',
    short: [
      'AI features draft trips, answer travel questions and read your tickets and booking emails. They can be wrong: check before you book or travel.',
      'What you send an AI feature goes to our AI provider to make the answer, and isn’t used to train their models.',
      'AI features and some searches use Travel credits. Credits have no cash value.',
    ],
    sections: [
      {
        heading: 'What the AI features are',
        body: [
          'getmethere uses AI models (currently from Anthropic) for the AI trip planner, the trip assistant, Ask AI, reading forwarded booking emails, statements and uploaded tickets, reading links you paste, and suggestions around the app. Voice input is turned into text by a speech-to-text provider (OpenAI or Groq).',
        ],
      },
      {
        heading: 'Check what the AI tells you',
        body: [
          'AI answers are made by a computer and can be wrong, out of date or incomplete, even when they sound sure. Times, prices, opening hours, distances, flight details and entry rules in AI-made plans are marked as AI-planned until you check them. Always confirm with the airline, hotel, venue or government before you book, pay or travel. AI answers are not legal, medical, financial or immigration advice.',
        ],
      },
      {
        heading: 'Your data and the AI',
        body: [
          'When you use an AI feature, we send the AI provider what it needs to answer: your request, the trip or page it is about, and any file, email or link you ask it to read. We don’t send your travel documents or passwords. Under our agreement the provider doesn’t use this to train its models and keeps it only for a limited time for safety checks. We keep a record of each AI use (the feature, the amount of credits, and a short summary) to run credits and prevent abuse. See the [[Privacy policy|/legal/privacy]].',
        ],
      },
      {
        heading: 'Fair use of AI',
        body: [
          'The AI features are for travel planning. We limit how fast and how much they can be used, and may refuse requests that aren’t about travel, that try to get around these rules, or that ask for harmful content. Breaking these rules can lose you access to AI features and credits.',
        ],
      },
      {
        heading: 'Travel credits',
        body: [
          '• Travel credits pay for AI features and some paid lookups (such as extra live flight searches and flight number lookups). How many each use takes is shown before or as you use it, and on [[How Travel credits work|/credits/about]].',
          '• Paid plans add credits each month. Monthly plan credits roll over for one month and then expire. Credits from packs and welcome credits don’t expire while your account is open.',
          '• Plan credits are used first, then pack credits.',
          '• Some AI uses are charged by how much work they take, so the final amount can differ a little from the estimate. If an AI request fails on our side, the held credits are returned.',
          '• Credits have no cash value, can’t be transferred or sold, and end when your account is deleted. Refunds for credit packs follow [[Payments and refunds|/legal/payments]].',
          '• We may change how many credits a feature uses. Changes won’t take away credits you already have.',
        ],
      },
      { heading: 'Contact', body: [contact] },
    ],
  },

  {
    id: 'payments',
    title: 'Payments and refunds',
    summary: 'Paid plans, renewals, cancelling, credit packs and refunds.',
    short: [
      'Paid plans are billed once a year and renew each year until you cancel.',
      'Cancel any time; you keep your plan until the end of the year you paid for.',
      'Bought in the iPhone app? Apple handles the payment, renewals and refunds.',
    ],
    sections: [
      {
        heading: 'Before payments go live',
        body: [
          'Payments are not switched on yet. Until they are, plans may be given for testing or as a gift, and nothing on this page will charge you. When we switch payments on, these terms apply.',
        ],
      },
      {
        heading: 'Plans and prices',
        body: [
          'Plans, prices and what each includes are on the [[Pricing|/pricing]] page. Prices are in US dollars unless shown otherwise, and taxes may be added where the law requires. We will tell you before we change the price of your plan, and the new price applies from your next renewal.',
        ],
      },
      {
        heading: 'Renewal and cancelling',
        body: [
          '• Paid plans are yearly and renew automatically for another year unless you cancel before the renewal date. We will remind you before a yearly renewal.',
          '• Cancel in Settings → Account → Plan & billing (web), or in your Apple ID subscriptions (iPhone app). You keep your plan until the end of the period you paid for, then move to Free.',
          '• Moving to a higher plan starts it straight away and charges the difference for the rest of your year. Moving to a lower plan takes effect at renewal.',
          '• If you go back to Free, your trips and data stay. Features of the paid plan stop, and you can’t add more than the Free limits allow, but nothing you made is deleted.',
        ],
      },
      {
        heading: 'Refunds',
        body: [
          '• New yearly plan bought on the web: if you change your mind, ask within 14 days of paying for a full refund.',
          '• Renewals bought on the web: ask within 14 days of the renewal charge and we will refund it if you haven’t used the paid features since.',
          '• Travel credit packs: unused packs can be refunded within 14 days of purchase. Packs you have started using can’t be refunded.',
          '• Purchases made in the iPhone app are handled by Apple. Ask Apple for a refund at reportaproblem.apple.com; we can’t refund those ourselves.',
          '• If something we charged you for didn’t work because of a fault on our side, tell us and we will put it right.',
          'To ask for a refund, use [[Help & support|/support]]. Nothing here limits refund rights you have under the law where you live.',
        ],
      },
      {
        heading: 'Payment providers',
        body: [
          'Card payments on the web are handled by Stripe, and purchases in the iPhone app by Apple. We don’t see or store your full card number.',
        ],
      },
      { heading: 'Contact', body: [contact] },
    ],
  },

  {
    id: 'community',
    title: 'Community rules',
    summary: 'The rules for votes, questions and answers, lists, public trips, messages and trip chats.',
    short: [
      'Share real, first-hand travel experience. Be kind and helpful.',
      'No spam, fake votes, hate, harassment or other people’s private details.',
      'Report anything that breaks these rules, and block anyone you don’t want to hear from.',
    ],
    sections: [
      {
        heading: 'Where these rules apply',
        body: [
          'Everywhere you post something others can see: votes and their comments, questions and answers, lists, sample days, public trips and profiles, messages to travel friends, and chats and comments on shared trips.',
        ],
      },
      {
        heading: 'Do',
        body: [
          '• Share what you actually saw, did, ate or stayed in.',
          '• Be useful: tips, times, prices and what to skip help the next traveller.',
          '• Be respectful, even when you disagree.',
          '• Say so if you have a connection to a place you post about (you work there, own it, or were given a free stay).',
        ],
      },
      {
        heading: 'Don’t',
        body: [
          '• Post fake, bought or swapped votes, or vote on your own business.',
          '• Spam, advertise, or post links to sell things, unless it is your claimed business listing.',
          '• Harass, threaten, bully or impersonate anyone.',
          '• Post hate speech, or attack people for who they are.',
          '• Share someone else’s private details (address, phone number, documents, booking references) without their permission.',
          '• Post sexual content, graphic violence, or anything illegal.',
          '• Post things you don’t have the right to share, such as other people’s photos or writing.',
          '• Use messages to contact people who haven’t connected with you, or keep messaging someone who has blocked you.',
        ],
      },
      {
        heading: 'Reporting and blocking',
        body: [
          'Use Report on any answer, question, message or profile that breaks these rules. Use Block to stop someone messaging you or seeing your activity. Reports go to our team, and we may hide content while we look at it.',
        ],
      },
      {
        heading: 'What we do',
        body: [
          'We may remove content, hold back votes from new or suspicious accounts, limit features, or suspend or close accounts that break these rules. We keep votes and rankings honest, so we may discount votes that look fake without telling the voter. If you think we got it wrong, tell us through [[Help & support|/support]].',
        ],
      },
      {
        heading: 'Copyright complaints',
        body: [
          `If you think something on getmethere uses your work without permission, send us the details (what it is, where it is on the site, and how to reach you) through [[Help & support|/support]] or by email to ${LEGAL_EMAIL}. We will remove it if it infringes, and tell the person who posted it.`,
        ],
      },
      { heading: 'Contact', body: [contact] },
    ],
  },
];

export function legalDoc(id: string | undefined): LegalDoc | undefined {
  return LEGAL_DOCS.find((d) => d.id === id);
}

/** For the lawyer: decisions these drafts make that a professional should check. Shown on /legal while in draft. */
export const OPEN_QUESTIONS: string[] = [
  'A dedicated privacy contact email (hello@ used).',
  'Minimum age (13 used) and parental consent wording.',
  'Whether to add an arbitration clause or class-action waiver (none included), and the governing law and courts (California, San Diego County used).',
  'Liability cap (greater of 12 months’ fees or US$50).',
  'Refund windows for plans and credit packs (14 days used) and auto-renewal notice rules (California and other states).',
  'Whether credits counted as “no cash value” meet gift-card and stored-value rules where we sell them.',
  'Whether affiliate click tracking or our activity records count as “sharing” under California law (we say we don’t sell or share).',
  'EU/UK data transfer basis, and whether we need an EU/UK representative.',
  'AI provider data terms (training and retention) to match the wording on the AI page.',
  'FTC disclosure wording for affiliate and future credit card links.',
];
