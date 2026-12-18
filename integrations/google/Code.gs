const CONTACT_EMAIL = "parham@atarrobotics.com";
const INQUIRY_TYPES = new Map([
  ["discovery_call", "Discovery call request"],
  ["pilot_information", "Pilot information request"]
]);
const MONTHLY_RETURN_RANGES = new Set([
  "Under 500",
  "500–1,999",
  "2,000–4,999",
  "5,000–19,999",
  "20,000 or more"
]);

/** Deliver a merchant inquiry from the website to Atar's inbox. */
function doPost(event) {
  const parameters = event?.parameter;
  if (!parameters || event.contentLength > 24000 || parameters.office_address) {
    return inquiryPage("Please try again", "Open the inquiry form on Atar's website or contact us by email.");
  }

  const inquiry = readInquiry(parameters);
  const validationError = validateInquiry(inquiry);
  if (validationError) return inquiryPage("Check your details", validationError);

  const lock = LockService.getScriptLock();
  try {
    if (!lock.tryLock(4000)) return inquiryBusy();

    const cache = CacheService.getScriptCache();
    const receiptKey = `receipt:${inquiryDigest(JSON.stringify(inquiry))}`;
    if (cache.get(receiptKey)) return inquirySent();

    const minute = Math.floor(Date.now() / 60000);
    const senderKey = `sender:${Math.floor(minute / 10)}:${inquiryDigest(inquiry.email.toLowerCase())}`;
    const minuteKey = `minute:${minute}`;
    const senderCount = Number(cache.get(senderKey) || 0);
    const minuteCount = Number(cache.get(minuteKey) || 0);
    if (senderCount >= 3 || minuteCount >= 20) return inquiryBusy();

    cache.put(senderKey, String(senderCount + 1), 600);
    cache.put(minuteKey, String(minuteCount + 1), 60);
    MailApp.sendEmail({
      to: CONTACT_EMAIL,
      replyTo: inquiry.email,
      subject: `Atar website inquiry | ${inquiry.type}`,
      body: inquiryEmail(inquiry)
    });

    // A cache eviction or write failure should not report an accepted email as unsent.
    try {
      cache.put(receiptKey, "sent", 300);
    } catch (error) {
      console.warn("Could not cache the inquiry receipt.");
    }
    return inquirySent();
  } catch (error) {
    return inquiryPage("Delivery could not be confirmed", "Go back to try again, or email Atar directly.");
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function readInquiry(parameters) {
  const field = (name) => String(parameters[name] ?? "").trim();
  return {
    type: INQUIRY_TYPES.get(field("inquiry_type")),
    name: field("full_name"),
    email: field("email"),
    company: field("company"),
    website: field("website"),
    monthlyReturns: field("monthly_returns"),
    returnsSolution: field("returns_solution"),
    challenge: field("challenge")
  };
}

function validateInquiry(inquiry) {
  if (!inquiry.type || !inquiry.name || !inquiry.company) {
    return "Choose an inquiry type and enter your full name and company name.";
  }
  if (inquiry.email.length > 254 || !/^[^\s@,;<>]+@[a-z\d-]+(?:\.[a-z\d-]+)+$/i.test(inquiry.email)) {
    return "Enter a valid work email address.";
  }
  if (inquiry.website && !/^https?:\/\/[^\s/?#]+(?:[/?#][^\s]*)?$/i.test(inquiry.website)) {
    return "Enter a company website starting with https:// or http://, or leave it blank.";
  }
  if (inquiry.monthlyReturns && !MONTHLY_RETURN_RANGES.has(inquiry.monthlyReturns)) {
    return "Choose a return-volume range or leave it blank.";
  }
  if (inquiry.name.length > 120 || inquiry.company.length > 160 || inquiry.website.length > 300 ||
      inquiry.returnsSolution.length > 160 || inquiry.challenge.length > 600) {
    return "Shorten the information you entered and try again.";
  }
  return "";
}

function inquiryEmail(inquiry) {
  return [
    ["Inquiry type", inquiry.type],
    ["Full name", inquiry.name],
    ["Work email", inquiry.email],
    ["Company name", inquiry.company],
    ["Company website", inquiry.website],
    ["Estimated monthly return volume", inquiry.monthlyReturns],
    ["Current returns management solution", inquiry.returnsSolution],
    ["Main returns challenge", inquiry.challenge]
  ].filter(([, value]) => value).map(([label, value]) => `${label}\n${value}`).join("\n\n");
}

function inquiryDigest(value) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(bytes);
}

function inquirySent() {
  return inquiryPage("Inquiry sent", "Thanks for reaching out. Atar will follow up at the work email you provided.");
}

function inquiryBusy() {
  return inquiryPage("Please try again shortly", "You can also contact Atar directly by email.");
}

function inquiryPage(title, message) {
  return HtmlService.createHtmlOutput(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${title} | Atar Robotics</title>
  <style>
    body { margin: 0; background: #e2e8de; color: #23201e; font: 1rem/1.6 system-ui, sans-serif; }
    main { box-sizing: border-box; width: min(100% - 32px, 34rem); margin: 8vh auto; padding: 2rem; background: #fffdfa; border-radius: 16px; }
    h1 { margin: 0 0 1rem; line-height: 1.15; }
    a { color: #355444; text-underline-offset: 4px; }
  </style>
</head>
<body>
  <main>
    <h1>${title}</h1>
    <p>${message}</p>
    <p><a href="https://atarrobotics.com/#talk" target="_top">Return to Atar</a></p>
    <p><a href="mailto:${CONTACT_EMAIL}" target="_top">${CONTACT_EMAIL}</a></p>
  </main>
</body>
</html>`).setTitle(`${title} | Atar Robotics`).addMetaTag("viewport", "width=device-width, initial-scale=1");
}
