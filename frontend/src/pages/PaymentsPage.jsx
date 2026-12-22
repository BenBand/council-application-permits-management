import React from 'react';
import { Link } from 'react-router-dom';
import { Icon, PageHeader } from '../components/ui';

const methods = [
  {
    name: 'Airtel Money',
    short: 'Airtel',
    initials: 'A',
    tone: 'airtel',
    note: 'Send and reconcile payments through Airtel Money.',
  },
  {
    name: 'Zamtel',
    short: 'Zamtel',
    initials: 'Z',
    tone: 'zamtel',
    note: 'Use Zamtel mobile money for council permit payments.',
  },
  {
    name: 'MTN Mobile Money',
    short: 'MTN',
    initials: 'M',
    tone: 'mtn',
    note: 'Pay with MTN Mobile Money and retain the transaction reference.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Identify the obligation',
    text: 'Open the application or permit and confirm the fee or payment requirement.',
  },
  {
    number: '02',
    title: 'Choose a mobile money method',
    text: 'Select Airtel Money, Zamtel, or MTN Mobile Money and complete the payment.',
  },
  {
    number: '03',
    title: 'Keep your reference',
    text: 'Save the transaction reference so finance can match payment to record.',
  },
  {
    number: '04',
    title: 'Receive confirmation',
    text: 'The council confirms payment and updates the relevant application or permit.',
  },
];

export default function PaymentsPage() {
  return (
    <div className="page-content">
      <PageHeader
        title="Payments"
        description="Understand the mobile money methods and steps used for council permit payments."
      >
        <Link className="btn btn-outline-social" to="/permits">
          <Icon name="permits" size={18} />
          View permits
        </Link>
      </PageHeader>

      <section className="panel payment-hero">
        <div className="payment-hero-copy">
          <span className="auth-eyebrow">Mobile money payments</span>
          <h2>Simple payments for council permits and services.</h2>
          <p>
            Supported providers make it easier for applicants and council staff to complete payments securely and
            keep clear records for reconciliation.
          </p>
          <div className="payment-hero-meta">
            <span><Icon name="check" size={16} /> Mobile money</span>
            <span><Icon name="check" size={16} /> Transaction reference</span>
            <span><Icon name="check" size={16} /> Council confirmation</span>
          </div>
        </div>
        <div className="payment-hero-art" aria-hidden="true">
          <span className="payment-orb payment-orb-one" />
          <span className="payment-orb payment-orb-two" />
          <Icon name="payments" size={44} />
        </div>
      </section>

      <div className="payment-method-grid">
        {methods.map((method) => (
          <div className="panel payment-method-card" key={method.name}>
            <span className={`payment-logo large ${method.tone}`}>{method.initials}</span>
            <h2>{method.name}</h2>
            <p>{method.note}</p>
            <span className="method-tag">{method.short} mobile money</span>
          </div>
        ))}
      </div>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>How payments work</h2>
            <p>A simple four-step process from obligation to confirmation.</p>
          </div>
        </div>
        <div className="steps-grid">
          {steps.map((step) => (
            <div className="step-card" key={step.number}>
              <span className="step-number">{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="content-grid">
        <section className="panel span-7">
          <div className="panel-header">
            <div>
              <h2>Payment guidance</h2>
              <p>Keep records tidy and make reconciliation straightforward.</p>
            </div>
          </div>
          <ul className="guidance-list">
            <li>
              <Icon name="search" size={18} />
              <div><strong>Match the reference</strong><p>Use the exact transaction reference from your mobile money statement.</p></div>
            </li>
            <li>
              <Icon name="building" size={18} />
              <div><strong>Link to the right record</strong><p>Confirm whether the payment applies to an application or a permit before submitting it.</p></div>
            </li>
            <li>
              <Icon name="alert" size={18} />
              <div><strong>Report discrepancies quickly</strong><p>Contact finance with the date, amount, provider, and reference if a payment is not showing.</p></div>
            </li>
          </ul>
        </section>
        <section className="panel span-5 guidance-contact">
          <h2>Need help with a payment?</h2>
          <p>Contact the council finance office with your payment details and the relevant application or permit reference.</p>
          <div className="contact-card">
            <span className="contact-icon"><Icon name="payments" size={22} /></span>
            <div>
              <strong>Finance office</strong>
              <small>Council payments support</small>
            </div>
          </div>
          <Link className="btn btn-primary btn-block" to="/applications">
            View applications
            <Icon name="arrow-right" size={18} />
          </Link>
        </section>
      </div>
    </div>
  );
}