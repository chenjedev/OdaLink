import { SiteHeader, SiteFooter } from "../components/SiteLayout";

export const metadata = {
  title: "Terms of Service | OdaLink",
  description:
    "The terms that apply when you use OdaLink to manage orders and sell through WhatsApp.",
};

// CHANGE THIS to the email you actually monitor.
const CONTACT_EMAIL = "odalinksupport@gmail.com";
const LAST_UPDATED = "18 December 2026";

const pageStyle = {
  maxWidth: 720,
  margin: "0 auto",
  padding: "40px 20px 64px",
  lineHeight: 1.7,
  fontSize: 16,
  color: "#1f2937",
};

const h1Style = { fontSize: 32, lineHeight: 1.2, margin: "0 0 8px" };
const h2Style = { fontSize: 20, margin: "36px 0 8px" };
const mutedStyle = { color: "#64748b", fontSize: 14, margin: "0 0 24px" };

export default function TermsPage() {
  return (
    <div className="oda-page">
      <SiteHeader compact />

      <main style={pageStyle}>
        <h1 style={h1Style}>Terms of Service</h1>
        <p style={mutedStyle}>Last updated: {LAST_UPDATED}</p>

        <p>
          These terms apply when you use OdaLink at odalink.store. By creating
          an account or using the service, you agree to them. If you do not
          agree, please do not use OdaLink.
        </p>

        <h2 style={h2Style}>1. What OdaLink is</h2>
        <p>
          OdaLink is a tool that helps sellers, mainly small retailers in
          Tanzania, organize orders, products and a store link, and receive
          orders through WhatsApp. OdaLink is a software service. We do not sell
          the products listed by sellers, and we do not deliver them.
        </p>

        <h2 style={h2Style}>2. Your account</h2>
        <p>
          You must give accurate information when you sign up and keep your
          login details private. You are responsible for what happens under your
          account. Tell us quickly if you think someone else has accessed it.
          You must be old enough to enter a binding agreement where you live.
        </p>

        <h2 style={h2Style}>3. Sellers and their customers</h2>
        <p>
          Each sale is an agreement between the seller and the buyer. The seller
          is fully responsible for the products, prices, descriptions, delivery,
          refunds and any taxes or licences that apply to their business.
          OdaLink is not a party to those sales and is not responsible for
          disputes between sellers and buyers.
        </p>

        <h2 style={h2Style}>4. Acceptable use</h2>
        <p>You agree not to use OdaLink to:</p>
        <ul>
          <li>sell illegal, stolen, counterfeit or dangerous goods;</li>
          <li>deceive buyers or take payment for goods you do not intend to supply;</li>
          <li>send spam or harass other people;</li>
          <li>try to break into, overload or interfere with the service;</li>
          <li>upload content that you do not have the right to use.</li>
        </ul>
        <p>
          We may remove content or suspend accounts that break these rules.
        </p>

        <h2 style={h2Style}>5. Free trial, plans and payment</h2>
        <p>
          OdaLink may offer a free trial period. After the trial, some features
          may require a paid plan. Prices, the payment method and the length of
          each plan will be shown to you before you pay. Payments may be made
          manually, for example by mobile money, and your plan is activated or
          renewed once we confirm the payment. If you do not pay when a plan
          ends, your account may be switched off until you do. We will give you
          reasonable notice before changing prices.
        </p>

        <h2 style={h2Style}>6. Your data</h2>
        <p>
          You keep ownership of the content you add to OdaLink, such as product
          details and order records. You allow us to store and process it only
          to run the service for you. How we handle personal information is
          explained in our{" "}
          <a href="/privacy" style={{ textDecoration: "underline" }}>
            Privacy Policy
          </a>
          .
        </p>

        <h2 style={h2Style}>7. Availability and changes</h2>
        <p>
          We work to keep OdaLink running, but we cannot promise it will always
          be available or free of errors. We may change, add or remove features.
          We encourage you to keep your own copy of important business records.
        </p>

        <h2 style={h2Style}>8. Ending your use</h2>
        <p>
          You can stop using OdaLink at any time and ask us to delete your
          account. We may suspend or close an account that breaks these terms or
          puts the service or other users at risk.
        </p>

        <h2 style={h2Style}>9. Limits on our responsibility</h2>
        <p>
          OdaLink is provided as it is. To the extent the law allows, we are not
          liable for lost sales, lost profits, lost data or other indirect
          losses that come from using the service, and our total responsibility
          for any claim is limited to the amount you paid us for OdaLink in the
          three months before the claim. Nothing in these terms removes rights
          that you have under the law and that cannot be removed.
        </p>

        <h2 style={h2Style}>10. Changes to these terms</h2>
        <p>
          We may update these terms. When we make an important change, we will
          tell you in the app or by email. Using OdaLink after a change means
          you accept the new terms.
        </p>

        <h2 style={h2Style}>11. Governing law</h2>
        <p>
          These terms are governed by the laws of the United Republic of
          Tanzania.
        </p>

        <h2 style={h2Style}>12. Contact</h2>
        <p>
          Questions about these terms? Write to us at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} style={{ textDecoration: "underline" }}>
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </main>

      <SiteFooter />
    </div>
  );
}
