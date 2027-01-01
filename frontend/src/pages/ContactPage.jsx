import React, { useState } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  FileText,
  ExternalLink,
  Send,
  CheckCircle2,
  Truck,
  Ruler,
  RotateCcw,
  ArrowRight,
} from 'lucide-react';
import HeroBanner from '../components/HeroBanner';
import { supportApi } from '../api/client';
import { useCart } from '../context/CartContext';
import { useLayoutModals } from '../components/Layout';

export function ContactPage() {
  const { showToast } = useCart();
  const { openTrackOrder, openSizeGuide } = useLayoutModals();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Order & Delivery Support',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      showToast('Please fill in your name, email, and message.', 'error');
      return;
    }
    setSubmitting(true);
    setSubmittedMsg('');
    try {
      const res = await supportApi.sendContact({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      const msg =
        res?.message || 'Thank you for reaching out! Our team will get back to you within 24 hours.';
      setSubmittedMsg(msg);
      showToast('Message sent to NT Footwear support!', 'success');
      setForm({
        name: '',
        email: '',
        phone: '',
        subject: 'Order & Delivery Support',
        message: '',
      });
    } catch (err) {
      showToast(err.message || 'Could not send message. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-14 space-y-10">
      <HeroBanner
        breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Contact Us' }]}
        titleOrder="white-first"
        titleWhite="CONTACT"
        titleYellow="US"
        subtitle="Have questions about sizing, orders, or wholesale partnerships? Our Ambur support team is ready to help you walk with confidence."
      />

      {/* Main Contact Form & Store Details */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left: Send Us a Message */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-purple-100 shadow-card p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-display font-extrabold text-2xl text-[#160F29]">
                Send Us a Message
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Fill out the form below and our team will respond within 24 business hours.
              </p>
            </div>

            {submittedMsg && (
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Message Received!</p>
                  <p className="text-xs mt-0.5">{submittedMsg}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#160F29] mb-1.5" htmlFor="c-name">
                    Full Name *
                  </label>
                  <input
                    id="c-name"
                    name="name"
                    type="text"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-purple-200 bg-[#F6F5FA]/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#160F29] mb-1.5" htmlFor="c-email">
                    Email Address *
                  </label>
                  <input
                    id="c-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-purple-200 bg-[#F6F5FA]/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#160F29] mb-1.5" htmlFor="c-phone">
                    Phone Number
                  </label>
                  <input
                    id="c-phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                    className="w-full px-4 py-2.5 rounded-xl border border-purple-200 bg-[#F6F5FA]/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#160F29] mb-1.5" htmlFor="c-subject">
                    Subject *
                  </label>
                  <select
                    id="c-subject"
                    name="subject"
                    value={form.subject}
                    onChange={handleChange}
                    className="w-full px-4 py-2.5 rounded-xl border border-purple-200 bg-[#F6F5FA]/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                  >
                    <option value="Order & Delivery Support">Order & Delivery Support</option>
                    <option value="Sizing & Fit Guidance">Sizing & Fit Guidance</option>
                    <option value="Returns & Exchanges">Returns & Exchanges</option>
                    <option value="Wholesale & Retail Partnership">Wholesale & Retail Partnership</option>
                    <option value="General Inquiry">General Inquiry</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#160F29] mb-1.5" htmlFor="c-message">
                  Message *
                </label>
                <textarea
                  id="c-message"
                  name="message"
                  rows={5}
                  value={form.message}
                  onChange={handleChange}
                  placeholder="Write your question, order ID, or feedback here..."
                  required
                  className="w-full px-4 py-3 rounded-xl border border-purple-200 bg-[#F6F5FA]/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-8 py-3 rounded-full bg-[#FACC15] hover:bg-[#F5B818] text-[#160F29] font-extrabold text-sm shadow-md transition inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Sending Message...' : 'Send Message'}</span>
              </button>
            </form>
          </div>

          {/* Right: Store Info & Map Card */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-3xl border border-purple-100 shadow-card p-6 space-y-4">
              <h2 className="font-display font-extrabold text-xl text-[#160F29]">
                Reach NT Footwear Directly
              </h2>

              <div className="space-y-3.5">
                <a
                  href="tel:+918300653374"
                  className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-[#F6F5FA] hover:bg-purple-50 border border-purple-100 transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#6D28D9] text-white flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Customer Care Phone
                    </p>
                    <p className="font-display font-bold text-base text-[#160F29]">
                      +91 83006 53374
                    </p>
                    <p className="text-[11px] text-gray-500">Mon – Sat, 9:30 AM – 7:30 PM IST</p>
                  </div>
                </a>

                <a
                  href="mailto:ntfootwear585@gmail.com"
                  className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-[#F6F5FA] hover:bg-purple-50 border border-purple-100 transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#FACC15] text-[#160F29] flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Support Email
                    </p>
                    <p className="font-display font-bold text-base text-[#160F29] break-all">
                      ntfootwear585@gmail.com
                    </p>
                    <p className="text-[11px] text-gray-500">We reply within 24 hours</p>
                  </div>
                </a>

                <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-[#F6F5FA] border border-purple-100">
                  <div className="w-10 h-10 rounded-xl bg-[#160F29] text-[#FACC15] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Flagship Store & Office Address
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-[#160F29] leading-relaxed mt-0.5">
                      No.10, 103/7, Sundhara Vinayagar Kovil, Near S.K. Road, Ambur - 635 802,
                      Tirupattur District, Tamilnadu
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-[#F6F5FA] border border-purple-100">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 text-[#6D28D9] flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      Registered Business GSTIN
                    </p>
                    <p className="font-display font-bold text-sm text-[#160F29]">
                      GST IN: 33CCJPT0067R1ZY
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Map Card */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0D0A16] via-[#1B1035] to-[#0D0A16] text-white p-6 shadow-card border border-purple-900/40">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-[#FACC15] text-[10px] font-extrabold uppercase tracking-wider">
                    <MapPin className="w-3 h-3" /> AMBUR, TAMIL NADU
                  </span>
                  <h3 className="font-display font-bold text-lg">Visit NT Footwear Flagship</h3>
                  <p className="text-xs text-purple-100/80 leading-relaxed">
                    Sundhara Vinayagar Kovil, Near S.K. Road, Ambur - 635 802
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-2xl bg-white/10 border border-white/15 p-4 flex items-center justify-between gap-3">
                <div className="text-xs text-purple-100">
                  <p className="font-bold text-white">Store Hours</p>
                  <p>Open Daily · 10:00 AM – 9:00 PM</p>
                </div>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=Sundhara+Vinayagar+Kovil+SK+Road+Ambur+635802+Tamil+Nadu"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FACC15] hover:bg-[#F5B818] text-[#160F29] font-extrabold text-xs shadow transition shrink-0"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Track Order / Size Guide / Returns Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-purple-100 shadow-card p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-xl bg-purple-50 text-[#6D28D9] flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-[#160F29]">Track Your Order</h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Check live shipment & dispatch status using your NT Footwear Order Number (e.g., NT-84920).
              </p>
            </div>
            <button
              type="button"
              onClick={openTrackOrder}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#6D28D9] hover:text-[#5B21B6]"
            >
              <span>Open Order Tracker</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-purple-100 shadow-card p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-[#F5B818] flex items-center justify-center">
                <Ruler className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-[#160F29]">Size & Fit Guide</h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Unsure between UK, US, or EU sizes? Compare exact foot-length charts for Men, Women & Kids.
              </p>
            </div>
            <button
              type="button"
              onClick={openSizeGuide}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#6D28D9] hover:text-[#5B21B6]"
            >
              <span>View Size Chart</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-purple-100 shadow-card p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <RotateCcw className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-[#160F29]">7-Day Easy Returns</h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Free doorstep size exchange or instant refund within 7 days of delivery for unworn pairs in original box.
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-700">
              Hassle-Free Pickup Across India
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}

export default ContactPage;
