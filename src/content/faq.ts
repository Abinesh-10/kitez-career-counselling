/**
 * Questions parents and students ask before booking. Every answer restates what the
 * site's own pages and policies already say (counselling page, refunds, delivery,
 * terms), so nothing here promises more than they do. Fees are deliberately not
 * quoted: they change, and each session shows its fee before anyone pays.
 *
 * Shown on the counselling page, marked up for search engines there, and repeated
 * in /llms.txt for AI assistants.
 */
export const FAQ: { question: string; answer: string }[] = [
  {
    question: "Who is career counselling at Kitez for?",
    answer:
      "Kitez works with students in Class 8 to 12 and their parents, including students exploring design careers. Parents are welcome in one-to-one sessions.",
  },
  {
    question: "Is the counselling online? Do we have to travel to Erode?",
    answer:
      "Counselling is offered online, so students anywhere in Tamil Nadu can take part from home. Kitez is based in Erode. Once your booking is confirmed, the joining details appear under My counselling bookings in your account.",
  },
  {
    question: "What is the difference between one-to-one counselling, group counselling and the aptitude assessment?",
    answer:
      "One-to-one counselling is a private session about your own situation. Group counselling is a scheduled session for students after Class 10, with a limited number of seats on each date. The aptitude assessment is a separate service with its own fee. It describes your aptitudes and interests and gives you a better-informed starting point for the conversation.",
  },
  {
    question: "What should we prepare before a one-to-one session?",
    answer:
      "Bring your subjects and marks so far, what you enjoy and what you don’t, and your family’s questions. In the session we look at which options deserve a closer look, what to find out about them, and what to do next.",
  },
  {
    question: "How much does career counselling cost?",
    answer:
      "Each session shows its fee and length before you pay, and the price shown at checkout is the price charged. There are no delivery or shipping charges. Counselling and the aptitude assessment are separate services with separate fees.",
  },
  {
    question: "How do I book and pay?",
    answer:
      "Choose a service and a time on the counselling page, then pay online through Razorpay. If online payment isn’t available, you can pay by UPI straight to Kitez. A seat is held for a short time while you pay, and the booking is confirmed once the payment is verified.",
  },
  {
    question: "What if the time we want isn’t listed?",
    answer:
      "You can ask for another time from the booking section. Nothing is booked until Kitez approves it and you pay.",
  },
  {
    question: "Can I cancel or get a refund?",
    answer:
      "Cancelling 48 hours or more before the session gives a full refund, or you can move to another available date. Between 24 and 48 hours before, you can move to another date once, without a refund. Less than 24 hours before, or if you don’t attend, there is no refund. If Kitez cancels or reschedules, you can choose another date or a full refund. The full policy is on the refunds and cancellations page.",
  },
  {
    question: "Will the aptitude assessment decide my career?",
    answer:
      "No. It helps you describe your aptitudes and notice patterns in your interests. It does not decide a career for you, predict marks, or guarantee admission, and it is not a medical or psychological diagnosis.",
  },
  {
    question: "Does counselling guarantee admission or marks?",
    answer:
      "No. Counselling supports your decisions, but it cannot guarantee admission, marks, scholarships or any particular result. Course rules, eligibility, fees and dates change every year, so always confirm them with the official source before acting.",
  },
];
