import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail, Phone, MapPin, Clock, Send, CheckCircle2,
  AlertCircle, MessageSquare, Building2, HelpCircle,
  ShieldCheck, ArrowRight, Sparkles
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import styles from './ContactPage.module.css';
import { usePageMeta } from '../../hooks/usePageMeta';
import { CONTACT, mailto } from '../../config/contact';

export default function ContactPage() {
  usePageMeta({
    title: 'Contact Dead2Deal',
    description: 'How to reach the Dead2Deal team about an account, an order, a dispute or a listing.',
  });
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    company: '',
    inquiryType: 'buyer_support',
    category: 'Industrial Machinery',
    message: '',
  });

  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const errs = {};
    if (!formData.fullName.trim()) errs.fullName = 'Please provide your full name.';
    if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) {
      errs.email = 'Please provide a valid corporate email.';
    }
    if (!formData.phone.trim() || formData.phone.length < 10) {
      errs.phone = 'Please provide a valid 10-digit phone number.';
    }
    if (!formData.company.trim()) errs.company = 'Company name is required.';
    if (!formData.message.trim() || formData.message.length < 15) {
      errs.message = 'Please provide a brief message (min 15 characters).';
    }
    return errs;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});

    // There is no contact endpoint yet, and a form that pretends to have sent something is
    // worse than no form: this opens the visitor's mail app with the enquiry already written,
    // addressed to the one inbox the platform actually reads.
    const subject = `Website enquiry: ${String(formData.inquiryType).replace(/_/g, ' ')}`;
    const body = [
      `Name: ${formData.fullName}`,
      `Company: ${formData.company}`,
      `Email: ${formData.email}`,
      `Phone: ${formData.phone}`,
      `Category: ${formData.category}`,
      '',
      formData.message,
    ].join('\n');
    window.location.href = `${mailto(subject)}&body=${encodeURIComponent(body)}`;
    setSubmitted(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  return (
    <div className={styles.page}>
      <PublicNavbar />

      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroContainer}>
          <div className={styles.badge}>
            <Sparkles size={14} />
            <span>Dedicated B2B Support &amp; Operations</span>
          </div>
          <h1 className={styles.heroTitle}>Contact Dead2Deal</h1>
          <p className={styles.heroSubtitle}>
            Have questions about listing surplus inventory, buying machinery, setting up escrow, or enterprise liquidation? Our team in New Delhi is ready to assist.
          </p>
        </div>
      </section>

      {/* Main Section */}
      <section className={styles.mainSection}>
        <div className={styles.container}>
          <div className={styles.contactGrid}>

            {/* Left: Contact Info & Support Cards */}
            <div className={styles.infoCol}>
              <h2 className={styles.infoHeading}>Get in Touch Directly</h2>
              <p className={styles.infoLead}>
                Connect with our dedicated category managers and trade operations team.
              </p>

              <div className={styles.contactCards}>
                <div className={styles.contactCard}>
                  <div className={styles.cardIconWrap}>
                    <Mail size={20} />
                  </div>
                  <div>
                    <h4>Email Support</h4>
                    <p>One inbox for buyers, sellers and the operations desk.</p>
                    <a href={mailto()} className={styles.cardLink}>
                      {CONTACT.email}
                    </a>
                  </div>
                </div>

                <div className={styles.contactCard}>
                  <div className={styles.cardIconWrap}>
                    <Phone size={20} />
                  </div>
                  <div>
                    <h4>Trade Desk &amp; Operations</h4>
                    <p>Put your order or RFQ number in the subject line and it reaches the desk.</p>
                    <a href={mailto('Trade desk')} className={styles.cardLink}>
                      {CONTACT.email}
                    </a>
                  </div>
                </div>

                <div className={styles.contactCard}>
                  <div className={styles.cardIconWrap}>
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h4>Registered Office</h4>
                    <p>Dead2Deal Technologies Pvt. Ltd.</p>
                    <address className={styles.address}>
                      India. The full postal address is published here once the entity registration is complete.
                    </address>
                  </div>
                </div>
              </div>

              {/* Escrow & Trust note */}
              <div className={styles.trustBox}>
                <ShieldCheck size={24} className={styles.trustIcon} />
                <div>
                  <h4>GST &amp; Escrow Security Hotline</h4>
                  <p>For urgent deal settlement, payment verification, or logistics dispute assistance, write to {CONTACT.email} with "Escrow" in the subject line.</p>
                </div>
              </div>
            </div>

            {/* Right: Contact Form */}
            <div className={styles.formCol}>
              <div className={styles.formCard}>
                {submitted ? (
                  <div className={styles.successBox}>
                    <div className={styles.successIcon}>
                      <CheckCircle2 size={48} />
                    </div>
                    <h3>Your enquiry is ready to send</h3>
                    <p>
                      Your mail app should have opened with the details you entered, addressed to{' '}
                      <strong>{CONTACT.email}</strong>. Send it from there and it reaches us.
                    </p>
                    <p>
                      Nothing was sent from this page by itself. If your mail app did not open, write
                      to <a href={mailto()} className={styles.cardLink}>{CONTACT.email}</a> directly.
                    </p>
                    <button
                      className={styles.resetBtn}
                      onClick={() => {
                        setSubmitted(false);
                        setFormData({
                          fullName: '',
                          email: '',
                          phone: '',
                          company: '',
                          inquiryType: 'buyer_support',
                          category: 'Industrial Machinery',
                          message: '',
                        });
                      }}
                      type="button"
                    >
                      Send Another Inquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate>
                    <h3 className={styles.formTitle}>Submit Business Inquiry</h3>
                    <p className={styles.formSub}>Fill out the details and your mail app opens with the enquiry ready to send.</p>

                    <div className={styles.formGroup}>
                      <label htmlFor="inquiryType">Inquiry Type *</label>
                      <select
                        id="inquiryType"
                        name="inquiryType"
                        value={formData.inquiryType}
                        onChange={handleChange}
                        className={styles.formSelect}
                      >
                        <option value="buyer_support">Buyer Support &amp; RFQ Assistance</option>
                        <option value="seller_onboarding">Sell Surplus Inventory / Onboarding</option>
                        <option value="enterprise_liquidation">Bulk Factory Liquidation (₹50L+)</option>
                        <option value="logistics_escrow">Escrow &amp; Freight Query</option>
                        <option value="partnership">Strategic Partnership</option>
                      </select>
                    </div>

                    <div className={styles.formRow}>
                      <div className={styles.formGroup}>
                        <label htmlFor="fullName">Full Name *</label>
                        <input
                          type="text"
                          id="fullName"
                          name="fullName"
                          maxLength={120}
                          placeholder="e.g. Rajesh Kumar"
                          value={formData.fullName}
                          onChange={handleChange}
                          className={`${styles.formInput} ${errors.fullName ? styles.inputError : ''}`}
                        />
                        {errors.fullName && <span className={styles.errorText}>{errors.fullName}</span>}
                      </div>

                      <div className={styles.formGroup}>
                        <label htmlFor="company">Company Name *</label>
                        <input
                          type="text"
                          id="company"
                          name="company"
                          maxLength={160}
                          placeholder="e.g. Apex Engineering Ltd."
                          value={formData.company}
                          onChange={handleChange}
                          className={`${styles.formInput} ${errors.company ? styles.inputError : ''}`}
                        />
                        {errors.company && <span className={styles.errorText}>{errors.company}</span>}
                      </div>
                    </div>

                    <div className={styles.formRow}>
                      <div className={styles.formGroup}>
                        <label htmlFor="email">Work Email *</label>
                        <input
                          type="email"
                          id="email"
                          name="email"
                          maxLength={254}
                          placeholder="rajesh@apexeng.com"
                          value={formData.email}
                          onChange={handleChange}
                          className={`${styles.formInput} ${errors.email ? styles.inputError : ''}`}
                        />
                        {errors.email && <span className={styles.errorText}>{errors.email}</span>}
                      </div>

                      <div className={styles.formGroup}>
                        <label htmlFor="phone">Phone Number *</label>
                        <input
                          type="tel"
                          id="phone"
                          name="phone"
                          maxLength={20}
                          placeholder="Your phone number"
                          value={formData.phone}
                          onChange={handleChange}
                          className={`${styles.formInput} ${errors.phone ? styles.inputError : ''}`}
                        />
                        {errors.phone && <span className={styles.errorText}>{errors.phone}</span>}
                      </div>
                    </div>

                    <div className={styles.formGroup}>
                      <label htmlFor="category">Primary Industry Category</label>
                      <select
                        id="category"
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        className={styles.formSelect}
                      >
                        <option>Industrial Machinery</option>
                        <option>Electrical &amp; Electronics</option>
                        <option>Metals &amp; Raw Materials</option>
                        <option>Chemicals &amp; Polymers</option>
                        <option>Packaging Materials</option>
                        <option>Automotive Components</option>
                        <option>Furniture &amp; Office Equipment</option>
                        <option>Other Surplus</option>
                      </select>
                    </div>

                    <div className={styles.formGroup}>
                      <label htmlFor="message">Message / Inventory Requirement *</label>
                      <textarea
                        id="message"
                        name="message"
                        rows={4}
                        maxLength={2000}
                        placeholder="Please describe your requirements, stock quantities, or specific questions..."
                        value={formData.message}
                        onChange={handleChange}
                        className={`${styles.formTextarea} ${errors.message ? styles.inputError : ''}`}
                      />
                      {errors.message && <span className={styles.errorText}>{errors.message}</span>}
                    </div>

                    <button
                      type="submit"
                      className={styles.submitBtn}
                      disabled={loading}
                    >
                      {loading ? 'Submitting...' : (
                        <>
                          <Send size={16} /> Send Inquiry
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>

          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
