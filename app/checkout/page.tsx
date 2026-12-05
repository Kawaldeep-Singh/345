import Link from "next/link";
import Image from "next/image";
import CheckoutForm from "./checkout-form";

export const metadata = { title: "Checkout | Dr. Althea 345 Relief Cream", robots: { index: false, follow: false } };

export default function CheckoutPage() {
  return <main className="checkout-page">
    <header className="checkout-top"><Link href="/" className="wordmark">DR. ALTHEA</Link><span>Secure checkout</span><Link href="/" className="checkout-back">Back to the ritual</Link></header>
    <div className="checkout-layout">
      <section className="checkout-main">
        <p className="eyebrow">YOUR DAILY RITUAL</p><h1>Make room for<br /><em>skin comfort.</em></h1>
        <p className="checkout-intro">A few details and your 345 Relief Cream will be on its way.</p>
        <CheckoutForm />
      </section>
      <aside className="checkout-summary">
        <div className="summary-photo"><Image src="/images/pack.png" alt="Dr. Althea 345 Relief Cream 50 ml" fill sizes="(max-width: 850px) 100vw, 34vw" /></div>
        <p className="summary-kicker">THE DAILY ESSENTIAL</p><h2>345 Relief Cream</h2><p className="summary-size">50 ml · Lightweight gel-cream</p>
        <div className="summary-note">Order total and delivery details are confirmed securely at checkout.</div>
        <Link href="/" className="text-link">Continue exploring</Link>
      </aside>
    </div>
    <footer className="checkout-footer"><span>DR. ALTHEA</span><span>Care, in balance.</span><Link href="/">Return to home</Link></footer>
  </main>;
}
