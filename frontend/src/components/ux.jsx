import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './ui';

// ============================================================================
// 1. EMPTY STATE — say why it's empty, then give one next step
// ============================================================================
export const EmptyState = ({
  icon = 'documents',
  title,
  description,
  actionLabel,
  actionHref,
  actionOnClick,
  children,
}) => (
  <div className="empty-state">
    <span className="empty-icon">
      <Icon name={icon} size={32} />
    </span>
    <h3>{title}</h3>
    {description && <p className="empty-description">{description}</p>}
    {children}
    {(actionLabel || actionHref || actionOnClick) && (
      <div className="empty-action" style={{ marginTop: 14 }}>
        {actionOnClick ? (
          <button type="button" className="btn btn-primary" onClick={actionOnClick}>
            {actionLabel}
          </button>
        ) : (
          <Link className="btn btn-primary" to={actionHref}>
            {actionLabel}
          </Link>
        )}
      </div>
    )}
  </div>
);

// ============================================================================
// 2. LOADING STATE — skeleton shape of what is coming (not a spinner)
// ============================================================================
export const Skeleton = ({ className = '', style }) => (
  <span className={`skeleton ${className}`} style={style} aria-hidden="true" />
);

export const SkeletonText = ({ lines = 3, className = '' }) => (
  <div className={`skeleton-text ${className}`}>
    {Array.from({ length: lines }).map((_, i) => (
      <span key={i} className="skeleton-line" />
    ))}
  </div>
);

export const LoadingState = ({
  text = 'Loading…',
  variant = 'list',
}) => {
  const rows = variant === 'card' ? 4 : variant === 'detail' ? 6 : 5;
  return (
    <div className="loading-state loading-skeleton">
      <div className="skeleton-header">
        <Skeleton className="skeleton-title" style={{ width: '40%', height: 20 }} />
        <Skeleton className="skeleton-sub" style={{ width: '70%', height: 14, marginTop: 8 }} />
      </div>
      <div className="skeleton-body">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="skeleton-row">
            <Skeleton style={{ width: '60%', height: 16 }} />
            <Skeleton style={{ width: '40%', height: 14, marginLeft: 'auto' }} />
          </div>
        ))}
      </div>
      {text && <p className="loading-text">{text}</p>}
    </div>
  );
};

// ============================================================================
// 3. ERROR STATE — what went wrong + how to fix it
// ============================================================================
export const ErrorState = ({
  title = 'Something went wrong',
  message,
  fix,
  retryLabel = 'Try again',
  retryOnClick,
  backLabel,
  backHref,
  icon = 'alert',
}) => (
  <div className="error-state">
    <span className="error-icon">
      <Icon name={icon} size={32} />
    </span>
    <h3>{title}</h3>
    {message && <p className="error-message">{message}</p>}
    {fix && <p className="error-fix"><strong>What to do:</strong> {fix}</p>}
    <div className="error-actions" style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
      {retryOnClick && (
        <button type="button" className="btn btn-primary" onClick={retryOnClick}>
          {retryLabel}
        </button>
      )}
      {(backLabel || backHref) && (
        <Link className="btn btn-outline-social" to={backHref || '/'} style={{ textDecoration: 'none' }}>
          {backLabel || 'Back to dashboard'}
        </Link>
      )}
    </div>
  </div>
);

// ============================================================================
// 4. NO INTERNET — notification banner on top
// ============================================================================
export const OfflineBanner = ({ onDismiss, onReconnect }) => (
  <div className="offline-banner" role="alert" aria-live="polite">
    <div className="offline-banner-inner">
      <Icon name="alert" size={18} className="offline-icon" />
      <div className="offline-message">
        <strong>You appear to be offline.</strong>
        <span>Some features may not work until your connection is restored.</span>
      </div>
      <div className="offline-actions">
        {onReconnect && (
          <button type="button" className="btn btn-sm btn-outline-social" onClick={onReconnect}>
            Try reconnecting
          </button>
        )}
        <button type="button" className="btn btn-sm btn-outline-social" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    </div>
  </div>
);

// ============================================================================
// 5. SLOW NETWORK — progress bar
// ============================================================================
export const ProgressBar = ({ percent = 0, label, showLabel = true }) => (
  <div className="progress-container" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={label || 'Loading'}>
    <div className="progress-track">
      <div className="progress-fill" style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
    </div>
    {showLabel && label && <div className="progress-label">{label}</div>}
  </div>
);

// ============================================================================
// 6. NO SEARCH RESULTS — suggest something instead of dead end
// ============================================================================
export const NoSearchResults = ({
  query,
  suggestions = [],
  onSuggest,
  onNewSearch,
}) => (
  <div className="no-results">
    <span className="no-results-icon">
      <Icon name="search" size={32} />
    </span>
    <h3>No results for “{query}”</h3>
    <p className="no-results-description">
      Try a different keyword, or browse recent applications and permits instead.
    </p>
    {suggestions.length > 0 && (
      <div className="no-results-suggestions">
        <p className="no-results-suggestions-label">Try searching for:</p>
        <div className="chip-list">
          {suggestions.map((term) => (
            <button key={term} type="button" className="chip" onClick={() => onSuggest(term)}>
              {term}
            </button>
          ))}
        </div>
      </div>
    )}
    <div className="no-results-actions" style={{ marginTop: 18, display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
      {onNewSearch && (
        <button type="button" className="btn btn-primary" onClick={onNewSearch}>
          New search
        </button>
      )}
      <Link className="btn btn-outline-social" to="/" style={{ textDecoration: 'none' }}>
        Back to dashboard
      </Link>
    </div>
  </div>
);

// ============================================================================
// 7. PERMISSION DENIED — explain why + way back
// ============================================================================
export const PermissionDenied = ({
  required,
  current,
  backLabel = 'Back to dashboard',
  backHref = '/',
  icon = 'shield',
}) => (
  <div className="permission-state">
    <span className="permission-icon">
      <Icon name={icon} size={32} />
    </span>
    <h3>You don't have permission to view this</h3>
    <p className="permission-message">
      This area requires the <strong>{required}</strong> role. Your account is currently
      <strong>{current}</strong>.
    </p>
    <p className="permission-fix">
      Ask your council administrator to update your role, or return to your dashboard.
    </p>
    <div className="permission-actions" style={{ marginTop: 20, display: 'flex', gap: 10, justifyContent: 'center' }}>
      <Link className="btn btn-primary" to={backHref} style={{ textDecoration: 'none' }}>
        {backLabel}
      </Link>
    </div>
  </div>
);

// ============================================================================
// 8. SESSION EXPIRED — save work before logging out
// ============================================================================
export const SessionExpired = ({
  onSaveAndExit,
  onDiscardAndExit,
  unsavedData,
}) => (
  <div className="session-expired">
    <span className="session-icon">
      <Icon name="alert" size={32} />
    </span>
    <h3>Your session has expired</h3>
    <p className="session-message">
      Please sign in again to continue. {unsavedData ? 'We have saved your unsaved changes so you can pick up where you left off.' : ''}
    </p>
    <div className="session-actions" style={{ marginTop: 22, display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
      {onSaveAndExit && (
        <button type="button" className="btn btn-primary" onClick={onSaveAndExit}>
          Save and sign in
        </button>
      )}
      <button type="button" className="btn btn-outline-social" onClick={onDiscardAndExit}>
        {onSaveAndExit ? 'Discard changes' : 'Sign in'}
      </button>
    </div>
  </div>
);

// ============================================================================
// 9. FORM VALIDATION — flag the mistake right where it happened
// ============================================================================
export const FormField = ({
  label,
  id,
  as,
  type = 'text',
  value,
  onChange,
  error,
  required = false,
  children,
  helperText,
  selectOptions,
  rows,
}) => {
  const hasError = !!error;
  const selectClass = `form-select ${hasError ? 'form-select-error' : ''}`;
  const inputClass = `form-control ${hasError ? 'form-control-error' : ''}`;
  const common = { id, value, onChange, error, required, hasError, helperText };
  return (
    <div className={`form-group ${hasError ? 'form-group-error' : ''}`}>
      <label htmlFor={id} className="form-label">
        {label}
        {required && <span className="form-required" aria-label="required"> *</span>}
      </label>
      {as === 'textarea' ? (
        <textarea
          id={id}
          className={inputClass}
          value={value}
          onChange={onChange}
          required={required}
          rows={rows}
          aria-invalid={hasError}
          aria-describedby={hasError ? `${id}-error` : undefined}
        />
      ) : selectOptions || as === 'select' ? (
        <select
          id={id}
          className={selectClass}
          value={value}
          onChange={onChange}
          aria-invalid={hasError}
          aria-describedby={hasError ? `${id}-error` : undefined}
        >
          {selectOptions
            ? selectOptions.map((opt) => (
                <option key={opt.value || opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
      ) : (
        <input
          id={id}
          type={type}
          className={inputClass}
          value={value}
          onChange={onChange}
          required={required}
          aria-invalid={hasError}
          aria-describedby={hasError ? `${id}-error` : undefined}
        />
      )}
      {hasError && (
        <span className="form-error" id={`${id}-error`} role="alert">
          <Icon name="alert" size={14} className="form-error-icon" />
          {error}
        </span>
      )}
      {!hasError && helperText && (
        <span className="form-helper">{helperText}</span>
      )}
    </div>
  );
};

export const FormErrorBanner = ({ message, onDismiss }) => (
  <div className="form-error-banner" role="alert">
    <Icon name="alert" size={16} className="form-error-icon" />
    <span>{message}</span>
    {onDismiss && <button type="button" className="form-error-dismiss" onClick={onDismiss} aria-label="Dismiss">×</button>}
  </div>
);

// ============================================================================
// 10. SUCCESS STATE — confirm, reassure, then show what happens next
// ============================================================================
export const SuccessState = ({
  title = 'Done',
  message,
  nextSteps = [],
  primaryActionLabel,
  primaryActionHref,
  primaryActionOnClick,
  secondaryActionLabel,
  secondaryActionHref,
  icon = 'check',
}) => (
  <div className="success-state">
    <span className="success-icon">
      <Icon name={icon} size={32} />
    </span>
    <h3>{title}</h3>
    {message && <p className="success-message">{message}</p>}
    {nextSteps.length > 0 && (
      <div className="success-next-steps">
        <p className="success-next-steps-label">What happens next:</p>
        <ul className="success-next-list">
          {nextSteps.map((step, i) => (
            <li key={i} className="success-next-item">
              <span className="success-next-number">{i + 1}</span>
              {step}
            </li>
          ))}
        </ul>
      </div>
    )}
    <div className="success-actions" style={{ marginTop: 20, display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
      {(primaryActionLabel || primaryActionHref || primaryActionOnClick) && (
        primaryActionOnClick ? (
          <button type="button" className="btn btn-primary" onClick={primaryActionOnClick}>
            {primaryActionLabel}
          </button>
        ) : (
          <Link className="btn btn-primary" to={primaryActionHref} style={{ textDecoration: 'none' }}>
            {primaryActionLabel}
          </Link>
        )
      )}
      {(secondaryActionLabel || secondaryActionHref) && (
        <Link className="btn btn-outline-social" to={secondaryActionHref || '/'} style={{ textDecoration: 'none' }}>
          {secondaryActionLabel || 'Back to dashboard'}
        </Link>
      )}
    </div>
  </div>
);
