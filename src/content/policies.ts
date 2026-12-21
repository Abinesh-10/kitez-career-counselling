import type { LegalSection, PolicySlug } from "@/lib/policies";

/**
 * The wording each policy page uses until the counsellor edits it in the admin pages.
 * "Reset to the original wording" there brings this text back.
 */
export const DEFAULT_POLICIES: Record<PolicySlug, { title: string; summary: string; sections: LegalSection[] }> = {
  "privacy": {
    title: "Privacy policy",
    summary: "What Kitez collects, why we collect it, who processes it and the choices you have.",
    sections: [
      { title: "Who this policy covers", paragraphs: [
        "Kitez Career Counselling (“Kitez”, “we”) operates this website. This policy applies to students, parents, guardians and anyone who sends us an enquiry.",
      ] },
      { title: "Information we collect", paragraphs: ["We ask only for what we need to provide the service."], points: [
        "Account details: name, email address, an optional phone number, whether you are 18 or older, and when you accepted the terms.",
        "For students under 18: a parent or guardian’s name and phone number, and when their consent was given.",
        "Enquiries: parent or guardian’s name, student’s name, class or level, academic stream, the guidance you need, phone number, preferred contact method and when you gave permission to be contacted.",
        "Purchases and bookings: what you bought or booked, amounts, order and payment references, payment status, and any note you add to a booking.",
        "Counselling records: the counsellor’s own notes about discussions with a student and what to follow up. Only authorised administrators can see them in the system.",
        "Video use: how much of a purchased video has been played, your saved position, and how many viewings you have completed.",
        "Technical data: our hosting and service providers may record information such as IP address, browser type and time of request to run and protect the service.",
      ] },
      { title: "Payment information", paragraphs: [
        "Payments are processed by Razorpay. Your card, bank and UPI credentials are entered with Razorpay. Kitez does not receive or store them. We keep the payment references and status.",
        "If online payment is unavailable, you may pay straight to Kitez’s UPI ID instead. We then keep the 12-digit UTR (bank reference) you give us and the screenshot you upload, so that we can check the payment. Only authorised administrators can see them, and we delete the screenshot about three months after the payment has been checked.",
      ] },
      { title: "How we use information", points: [
        "To create and secure your account.",
        "To give you the videos you bought and to apply the two-viewing limit.",
        "To take, confirm and manage counselling and assessment bookings.",
        "To reply to your enquiry by the method you chose.",
        "To verify payments, handle refunds and keep required financial records.",
        "To prevent misuse and to fix problems.",
      ] },
      { title: "Consent", paragraphs: [
        "We process your information with your consent, given when you register or send an enquiry, and as needed to provide what you ask for or to meet legal duties. You may withdraw consent at any time by contacting us. Withdrawing it may mean we can no longer provide some services, and it does not affect earlier processing.",
      ] },
      { title: "Students under 18", points: [
        "A person under 18 should register, send an enquiry, buy or book only with the permission and involvement of a parent or guardian.",
        "Registration asks for a parent or guardian’s details and consent, and the enquiry form asks you to confirm permission. We may ask a parent or guardian to confirm it further.",
        "We do not use students’ information for advertising or behavioural tracking.",
        "A parent or guardian may ask to see, correct or delete their child’s information.",
      ] },
      { title: "Sharing", paragraphs: ["We do not sell personal information. It is shared only as needed with:"], points: [
        "Supabase, for our database and sign-in.",
        "Razorpay, for payments and refunds.",
        "Bunny Stream, for delivering videos.",
        "Google Calendar, if Kitez connects it, which holds the times of booked sessions and the names of the students attending.",
        "Our website hosting provider.",
        "Authorities, where the law requires it.",
      ] },
      { title: "Where information is processed", paragraphs: [
        "Some providers may process information outside India. We use them only to run the service, subject to applicable law.",
      ] },
      { title: "Cookies and local storage", paragraphs: [
        "We use cookies to keep you signed in. The video player stores an identifier on your device so that you can resume and so that one viewing plays on one device at a time. The video and payment providers may set their own cookies. We do not add advertising or analytics trackers.",
      ] },
      { title: "Keeping and protecting information", paragraphs: [
        "We keep information only as long as needed for the service, for our legitimate records and to meet legal duties. Enquiries that are no longer needed can be deleted. Some payment records must be kept for tax or legal reasons.",
        "We use access controls so that students see only their own records and administration is limited to authorised accounts. No online service can promise complete security.",
      ] },
      { title: "Your rights", points: [
        "Ask what information we hold about you and how it is used.",
        "Ask us to correct or update it. You can change your name and phone number in your profile.",
        "Ask us to delete it, unless we must keep it by law.",
        "Withdraw consent, raise a complaint, or nominate someone to exercise your rights as the law allows.",
      ] },
      { title: "Contact and changes", paragraphs: [
        "To use these rights or raise a privacy concern, send us a message through the form on our Contact page and choose “Something else”. If you are not satisfied with our response, you may have the right to complain to the data protection authority under Indian law.",
        "We may update this policy. The current version will be published on this page.",
      ] },
    ],
  },
  "terms": {
    title: "Terms and course access",
    summary: "The rules for using this website, buying videos and booking sessions.",
    sections: [
      { title: "Agreement", paragraphs: [
        "By using this website, creating an account, or buying or booking a service from Kitez Career Counselling, you agree to these terms, the privacy policy and the refunds and cancellations policy.",
      ] },
      { title: "Accounts and eligibility", points: [
        "Give accurate information and keep it up to date.",
        "An account is for one student. Keep your password private and do not share the account.",
        "A student under 18 needs a parent or guardian’s permission to register, buy or book. The parent or guardian accepts these terms on the student’s behalf.",
        "Tell us promptly if you think someone else has used your account.",
      ] },
      { title: "Course access", points: [
        "Each video is bought individually. Access is for your personal, non-commercial learning.",
        "A purchase includes two complete viewings. It has no expiry date, subject to that limit.",
        "A video unlocks only after your payment is verified.",
      ] },
      { title: "How viewings are counted", points: [
        "A viewing begins when you press the button to start watching. Opening or refreshing a page does not begin one.",
        "A viewing is used once the required share of the video has actually been played (90% unless a different figure is shown). Skipped parts do not count as watched.",
        "You can pause, close the page and resume later without using another viewing.",
        "An unfinished viewing plays on one device at a time and can be reopened only a limited number of times. Contact us if you reach the limit because of a genuine problem.",
        "Playback faster than 2× is not counted as watched.",
        "After both viewings, playback closes for that purchase.",
      ] },
      { title: "What is not allowed", points: [
        "Recording, copying, downloading, re-uploading, selling or sharing any video or preview.",
        "Showing a video to a paying or public audience.",
        "Interfering with playback tracking, payment, security or another person’s account.",
      ] },
      { title: "Enforcing these terms", paragraphs: [
        "We may suspend an account or withdraw access if these terms are seriously or repeatedly broken. Where reasonable, we will explain why and give you a chance to respond.",
      ] },
      { title: "Prices and payments", points: [
        "Prices are shown in Indian rupees. The price shown at checkout is the price charged for that order.",
        "Razorpay processes online payments under its own terms. If online payment is unavailable, you may pay by UPI straight to Kitez and send us the payment reference. The order is confirmed once we have checked that payment.",
        "If money is received but we cannot complete the order, the payment is marked “Refund due” and refunded as described in the refund policy.",
      ] },
      { title: "Counselling and assessments", points: [
        "A booking is confirmed only after payment is verified. A seat is held for a short time while you pay.",
        "Please be on time. Joining or venue details appear in your dashboard.",
        "Counselling and psychometric assessment are separate services with separate fees.",
        "An assessment describes aptitudes and interests. It is not a medical or psychological diagnosis.",
      ] },
      { title: "No guaranteed outcomes", paragraphs: [
        "Our videos, workbooks and counselling support your decisions. They do not guarantee admission, marks, scholarships, employment or any particular result. Decisions remain with the student and family.",
        "Courses, eligibility rules, fees and dates change. Confirm them with official sources before acting.",
      ] },
      { title: "Content and downloads", paragraphs: [
        "The website, videos and workbooks belong to Kitez or their respective owners. You may download and print the free workbooks for personal or family use. Do not sell or republish them.",
      ] },
      { title: "Availability and responsibility", paragraphs: [
        "We try to keep the service available but cannot promise it will never be interrupted. If a fault on our side stops you from using a purchase, we will restore access or offer a suitable remedy. Nothing in these terms limits rights that cannot be limited under law. Otherwise, our responsibility for a purchase is limited to the amount you paid for it.",
      ] },
      { title: "Changes, law and complaints", paragraphs: [
        "We may update these terms. Changes do not reduce the viewings already included in an existing purchase.",
        "These terms are governed by the laws of India. Please contact us through the Contact page first so that we can try to resolve any complaint.",
      ] },
    ],
  },
  "refund-policy": {
    title: "Refunds and cancellations",
    summary: "When you can get your money back, how to cancel or move a booking, and how refunds are paid.",
    sections: [
      { title: "Video purchases", points: [
        "You can ask for a full refund within 7 days of purchase if you have not started any viewing.",
        "Once you start a viewing, the video is not refundable.",
        "If a video cannot be played because of a fault on our side that we cannot fix, we will restore your viewing or refund the purchase.",
        "A weak internet connection or an unsupported device on your side does not qualify for a refund. A free preview, where offered, helps you check playback first.",
      ] },
      { title: "Cancelling a counselling or assessment booking", paragraphs: ["Timing is measured from the scheduled start of your session."], points: [
        "48 hours or more before: a full refund, or move to another available date.",
        "Between 24 and 48 hours before: you can move to another available date once. No refund.",
        "Less than 24 hours before, or if you do not attend: no refund.",
        "Once an assessment has been started or its report prepared, it is not refundable.",
      ] },
      { title: "Packages and part-used services", paragraphs: [
        "If you bought several sessions together and cancel part-way, any refund covers only unused parts, after allowing for the regular price of the parts already delivered.",
      ] },
      { title: "If Kitez cancels or reschedules", points: [
        "You can choose another date or a full refund. This also applies if a group session is cancelled.",
        "We will tell you as early as we reasonably can.",
      ] },
      { title: "Failed, duplicate and unfulfilled payments", points: [
        "A failed or cancelled payment unlocks nothing. If your account was debited, your bank or Razorpay normally reverses it.",
        "If a payment succeeds but the order cannot be completed, for example because the last seat has gone or you already own the video, it is marked “Refund due” and refunded in full.",
        "If you were charged twice for the same item, the extra payment is refunded in full.",
      ] },
      { title: "How to ask", paragraphs: [
        "Send a message through the form on our Contact page and choose “Something else”. We will contact you to confirm the details. Please keep the order and payment references shown under Payments in your dashboard ready. Online cancellation is not available yet.",
      ] },
      { title: "How refunds are paid", points: [
        "We aim to review a request within 2 working days.",
        "Approved refunds are started within 5 working days, to the original payment method: through Razorpay for online payments, and by UPI back to the account that paid for UPI payments.",
        "Your bank usually shows the money 5 to 7 working days after that. Timing depends on the bank.",
        "A full refund withdraws the video access or booking that the payment gave.",
      ] },
      { title: "Your legal rights", paragraphs: ["This policy does not remove any right you have under consumer protection or other applicable law."] },
    ],
  },
  "delivery": {
    title: "Delivery of videos and sessions",
    summary: "What you receive after you pay, and how quickly. Nothing is posted: everything is delivered online.",
    sections: [
      { title: "Videos", points: [
        "Videos are delivered online, in your Kitez account. Nothing is shipped.",
        "Once your payment is verified, the video unlocks in your account straight away, under “Purchased videos”.",
        "You watch it in your browser. Each purchase includes the number of viewings shown on the video page.",
        "If you paid by UPI straight to Kitez, the video unlocks after we have checked the payment. We aim to do this within 1 working day.",
      ] },
      { title: "Counselling and assessment sessions", points: [
        "A session is confirmed once your payment is verified. You can then see it under “My bookings”, with its date and time in Indian Standard Time.",
        "Joining or venue details appear in “My bookings” on your confirmed session. We may also email them to you.",
        "If you paid by UPI straight to Kitez, the session is held for you while we check the payment, and confirmed once it is checked.",
        "If you ask for a time that is not listed, nothing is booked until Kitez approves it and you pay.",
      ] },
      { title: "If something does not arrive", points: [
        "If your payment went through but the video has not unlocked or the session is not shown, first refresh your dashboard and check “Payments” for its status.",
        "If it is still missing after a few minutes (or one working day for UPI payments), send us a message through the Contact page with your payment reference. We will fix it or refund you, as described in the refund policy.",
      ] },
      { title: "Charges", paragraphs: [
        "There are no delivery or shipping charges. The price you pay is the price shown at checkout.",
      ] },
    ],
  },
};
