export default function PrivacyPage() {
  return (
    <main style={{ maxWidth: 760, margin: "40px auto", padding: "0 20px", lineHeight: 1.7, fontFamily: "system-ui, sans-serif" }}>
      <h1>Privacy Policy — WhatsApp CRM Demo</h1>
      <p><strong>Last updated:</strong> December 13, 2026</p>
      <p>This service is a demonstration CRM that connects a WhatsApp Business number to an order-management backend. This page explains what data it processes and why.</p>
      <h2>Data we process</h2>
      <ul>
        <li>WhatsApp messages sent to or from the connected business number, including sender phone number, message text, and timestamps.</li>
        <li>Order details derived from those messages (products, quantities) and customer records created from sender phone numbers.</li>
        <li>Account identifiers provided by Meta (WhatsApp Business Account and phone number IDs) needed to operate the integration.</li>
      </ul>
      <h2>Purpose</h2>
      <p>Messages are used solely to answer customer enquiries, record orders, and manage stock/conversations inside this CRM. We do not sell personal data and do not use messages for advertising.</p>
      <h2>Retention</h2>
      <p>Demo data is stored in a PostgreSQL database and retained only as needed to operate the demo. In-memory demo data on the public website is discarded when the server instance restarts.</p>
      <h2>Third parties</h2>
      <p>Message delivery uses the Meta WhatsApp Business Cloud API. Database hosting is provided by Neon. No other third parties receive message content.</p>
      <h2>Contact</h2>
      <p>Questions about this policy: <a href="mailto:oufr29@gmail.com">oufr29@gmail.com</a></p>
    </main>
  );
}
