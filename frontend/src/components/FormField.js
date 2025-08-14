import React from 'react';
import './FormField.css';

const FormField = ({ field, register, error, labelOverride, hintOverride }) => {
  const commonProps = {
    id: field.id,
    className: `form-control ${error ? 'error' : ''}`,
    placeholder: field.placeholder,
    ...register(field.name)
  };

  const renderField = () => {
    if (field.type === 'select') {
      return (
        <select {...commonProps}>
          <option value="">{field.placeholder || 'Select an option'}</option>
          {(field.options || []).map((option, idx) => (
            <option key={idx} value={option.value}>{option.text}</option>
          ))}
        </select>
      );
    }

    if (field.type === 'textarea') {
      return (
        <textarea
          {...commonProps}
          rows={4}
          maxLength={field.validation?.maxlength || undefined}
          minLength={field.validation?.minlength || undefined}
        />
      );
    }

    const inputType = ['text', 'tel', 'number', 'email', 'password', 'date'].includes(field.type)
      ? field.type
      : 'text';

    return (
      <input
        {...commonProps}
        type={inputType}
        maxLength={field.validation?.maxlength || undefined}
        minLength={field.validation?.minlength || undefined}
        pattern={field.validation?.pattern || undefined}
      />
    );
  };

  const getFieldHint = () => {
    if (hintOverride) return hintOverride;
    const name = (field.name || '').toLowerCase();
    if (name.includes('aadhaar')) return 'Enter 12-digit Aadhaar number (required for all UDYAM registrations)';
    if (name.includes('mobile')) return 'Enter 10-digit mobile number starting with 6-9';
    if (name.includes('otp')) return 'Enter 6-digit OTP received on mobile';
    if (name.includes('pan')) return 'Enter PAN in format ABCDE1234F (required for all business types)';
    if (name === 'dob') return 'Select your Date of Birth';
    if (name.includes('gstin')) return 'Enter 15-digit GSTIN (required for Company/LLP/Cooperative/Society/Trust)';
    if (name.includes('business_type')) return 'Select your business type to determine required documents';
    return '';
  };

  const getBusinessTypeInfo = () => {
    const name = (field.name || '').toLowerCase();
    if (!name.includes('business_type')) return null;
    return (
      <div className="business-type-hint">
        <small>
          <strong>Document Requirements:</strong><br/>
          • Proprietorship: Aadhaar of proprietor<br/>
          • Partnership: Aadhaar of managing partner<br/>
          • HUF: Aadhaar of karta<br/>
          • Company/LLP/Cooperative/Society/Trust: GSTIN + PAN + Aadhaar
        </small>
      </div>
    );
  };

  return (
    <div className="form-field">
      <label htmlFor={field.id} className="field-label">
        {labelOverride || field.label}
        {field.required && <span className="required">*</span>}
      </label>

      {renderField()}

      {error && <div className="error-message">{error.message}</div>}

      {getFieldHint() && (
        <div className="field-hint"><small>{getFieldHint()}</small></div>
      )}

      {getBusinessTypeInfo()}
    </div>
  );
};

export default FormField;
