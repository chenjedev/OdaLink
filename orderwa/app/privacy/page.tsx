import { SiteHeader, SiteFooter } from "../components/SiteLayout";

export const metadata = {
  title: "Privacy Policy | OdaLink",
  description:
    "How OdaLink collects, uses and protects information when you manage orders and sell through WhatsApp.",
};

const CONTACT_EMAIL = "odalinksupport@gmail.com";
const LAST_UPDATED = "19 December 2026";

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

export default function PrivacyPage() {
  return (
    <div className="oda-page">
      <SiteHeader compact />

      <main style={pageStyle}>
        <h1 style={h1Style}>Privacy Policy</h1>
        <p style={mutedStyle}>Last updated: {LAST_UPDATED}</p>

        <p>
          OdaLink (odalink.store) helps small businesses in Tanzania organize
          products and receive customer orders on WhatsApp. This page explains
          what information we collect, how we use it, and the choices you have.
          By using OdaLink, you agree to this policy.
        </p>

        <h2 style={h2Style}>1. Information we collect</h2>
        <p>
          <strong>From sellers (people with an OdaLink account):</strong>
        </p>
        <ul>
          <li>
            Account details: your email address, and your name and profile
            picture if you sign in with Google.
          </li>
          <li>
            Shop details you enter: shop name, WhatsApp number, payment
            instructions, products, prices and product photos.
          </li>
          <li>The orders your customers place in your shop.</li>
        </ul>
        <p>
          <strong>From customers who order from a seller&apos;s shop:</strong>
        </p>
        <ul>
          <li>
            The name and phone number they enter at checkout, and the items
            and total of their order.
          </li>
        </ul>
        <p>
          Customers do not need an OdaLink account. We do not collect card
          numbers, and OdaLink does not hold or move your money.
        </p>

        <h2 style={h2Style}>2. How we sign you in</h2>
        <p>
          OdaLink does not use passwords. You sign in with a one-time code sent
          to your email, or with your Google account. If you use Google, we
          receive only your email address, name and profile picture. We never
          see your Google password.
        </p>

        <h2 style={h2Style}>3. How we use information</h2>
        <p>We use information only to run OdaLink, which means to:</p>
        <ul>
          <li>log you in and keep your account secure;</li>
          <li>show your shop and products to your customers;</li>
          <li>save orders and show them to the seller they were placed with;</li>
          <li>send you sign-in codes and important messages about your account;</li>
          <li>fix problems and improve the service.</li>
        </ul>
        <p>We do not sell your information and we do not show ads.</p>

        <h2 style={h2Style}>4. Who can see your information</h2>
        <ul>
          <li>
            <strong>Sellers</strong> can see their own shop data and the orders
            placed in their shop, including the customer&apos;s name and phone
            number. They cannot see other sellers&apos; data.
          </li>
          <li>
            <strong>Customers</strong> can see the public shop page: shop name,
            products, prices and photos.
          </li>
          <li>
            <strong>Our service providers</strong> process data for us, as
            described below.
          </li>
        </ul>
        <p>
          We may also share information if the law requires it, or to protect
          the safety of our users and the service.
        </p>

        <h2 style={h2Style}>5. Where information is stored</h2>
        <p>
          Your data is stored with trusted providers: Supabase for the
          database, login and file storage, Vercel for hosting, and Resend for
          sending emails such as sign-in codes. Google handles the &quot;Continue
          with Google&quot; sign-in. These providers may process data on servers
          outside Tanzania, and they handle it only to provide their services to
          us.
        </p>

        <h2 style={h2Style}>6. How long we keep it</h2>
        <p>
          We keep your information while your account is active. If you ask us
          to delete your account, we will delete your account and shop data,
          except where we must keep something for legal or security reasons.
        </p>

        <h2 style={h2Style}>7. Security</h2>
        <p>
          We use access controls so that each seller can only reach their own
          data, and sign-in codes expire quickly and work only once. No online
          service is completely risk-free, so please keep your email account
          secure, because it is how you sign in.
        </p>

        <h2 style={h2Style}>8. Your choices</h2>
        <ul>
          <li>You can edit your shop details in Settings at any time.</li>
          <li>
            You can ask us to see, correct or delete the information we hold
            about you.
          </li>
          <li>
            Customers who want their order details removed can contact us or
            the seller they ordered from.
          </li>
        </ul>
        <p>
          To make any of these requests, write to us at the email below. We
          will respond as soon as we reasonably can.
        </p>

        <h2 style={h2Style}>9. Children</h2>
        <p>
          OdaLink is made for businesses and is not meant for children. We do
          not knowingly collect information from children.
        </p>

        <h2 style={h2Style}>10. Changes to this policy</h2>
        <p>
          We may update this policy. When we make an important change, we will
          tell you in the app or by email, and we will change the date at the
          top of this page.
        </p>

        <h2 style={h2Style}>11. Contact</h2>
        <p>
          Questions about your privacy? Write to us at{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} style={{ textDecoration: "underline" }}>
            {CONTACT_EMAIL}
          </a>
          . You can also read our{" "}
          <a href="/terms" style={{ textDecoration: "underline" }}>
            Terms of Service
          </a>
          .
        </p>
      </main>

      <SiteFooter />
    </div>
  );
}
