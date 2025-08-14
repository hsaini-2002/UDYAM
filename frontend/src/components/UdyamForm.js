import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import FormField from './FormField';
import './UdyamForm.css';

const UdyamForm = ({ formSchema }) => {
  const [currentStep, setCurrentStep] = useState('step1');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const createValidationSchema = (step) => {
    const stepFields = formSchema.steps[step].fields;
    const schema = {};

    stepFields.forEach(field => {
      let fieldSchema;

      if (field.type === 'date' || field.name === 'dob') {
        fieldSchema = yup
          .date()
          .typeError('Please select a valid date')
          .max(new Date(), 'Date of Birth cannot be in the future');
        if (field.required) {
          fieldSchema = fieldSchema.required('Date of Birth is required');
        }
        schema[field.name] = fieldSchema;
        return;
      }

      fieldSchema = yup.string();

      if (field.required) {
        fieldSchema = fieldSchema.required(`${field.label} is required`);
      }
      if (field.validation.minlength) {
        fieldSchema = fieldSchema.min(
          parseInt(field.validation.minlength),
          `${field.label} must be at least ${field.validation.minlength} characters`
        );
      }
      if (field.validation.maxlength) {
        fieldSchema = fieldSchema.max(
          parseInt(field.validation.maxlength),
          `${field.label} must be at most ${field.validation.maxlength} characters`
        );
      }
      if (field.validation.regex && field.validation.regex !== '') {
        if (field.name === 'aadhaar_number') {
          fieldSchema = fieldSchema.matches(new RegExp(field.validation.regex), 'Please enter a valid 12-digit Aadhaar number');
        } else if (field.name === 'mobile_number') {
          fieldSchema = fieldSchema.matches(new RegExp(field.validation.regex), 'Please enter a valid 10-digit mobile number starting with 6-9');
        } else if (field.name === 'otp') {
          fieldSchema = fieldSchema.matches(new RegExp(field.validation.regex), 'Please enter a valid 6-digit OTP');
        } else if (field.name === 'pan_number') {
          fieldSchema = fieldSchema.matches(new RegExp(field.validation.regex), 'Please enter a valid PAN number (e.g., ABCDE1234F)');
        } else if (field.name === 'gstin') {
          fieldSchema = fieldSchema.matches(new RegExp(field.validation.regex), 'Please enter a valid 15-digit GSTIN');
        } else {
          fieldSchema = fieldSchema.matches(new RegExp(field.validation.regex), `${field.label} format is invalid`);
        }
      }

      schema[field.name] = fieldSchema;
    });

    if (step === 'step2') {
      schema.aadhaar_number = yup
        .string()
        .required('Aadhaar number is required for UDYAM registration')
        .matches(/^\d{12}$/, 'Please enter a valid 12-digit Aadhaar number');

      schema.business_type = yup
        .string()
        .required('Business type is required')
        .test('business-type-validation', 'Invalid business type', function (value) {
          const validTypes = ['proprietorship', 'partnership', 'huf', 'private_limited', 'public_limited', 'llp', 'cooperative_society', 'society', 'trust'];
          return validTypes.includes(value);
        });

      schema.pan_number = yup
        .string()
        .required('PAN number is required for UDYAM registration')
        .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Please enter a valid PAN number (e.g., ABCDE1234F)');

      schema.gstin = yup
        .string()
        .when('business_type', {
          is: (businessType) => ['private_limited', 'public_limited', 'llp', 'cooperative_society', 'society', 'trust'].includes(businessType),
          then: (schema) => schema
            .required('GSTIN is required for this business type')
            .matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Please enter a valid 15-digit GSTIN'),
          otherwise: (schema) => schema.optional(),
        });
    }

    return yup.object().shape(schema);
  };

  const validationSchema = createValidationSchema(currentStep);
  const { register, handleSubmit, formState: { errors }, reset, watch } = useForm({ resolver: yupResolver(validationSchema), mode: 'onChange' });

  const watchedBusinessType = watch('business_type');

  const onSubmit = async (data) => {
    try {
      setSubmitting(true);
      setMessage({ type: '', text: '' });
      const response = await fetch('http://localhost:5001/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ step: currentStep, data }) });
      const result = await response.json();
      if (result.success) {
        setMessage({ type: 'success', text: result.message });
        if (currentStep === 'step1') { setTimeout(() => { setCurrentStep('step2'); reset(); setMessage({ type: '', text: '' }); }, 2000); }
        else { setMessage({ type: 'success', text: 'Registration completed successfully! You will receive a confirmation shortly.' }); }
      } else { setMessage({ type: 'error', text: result.error }); }
    } catch (error) { setMessage({ type: 'error', text: 'Failed to submit form. Please try again.' }); }
    finally { setSubmitting(false); }
  };

  const getAadhaarOverrides = () => {
    const type = (watchedBusinessType || '').toLowerCase();
    if (type === 'proprietorship') return { label: 'Aadhaar Number (of Proprietor)', hint: 'Enter 12-digit Aadhaar number of the proprietor' };
    if (type === 'partnership') return { label: 'Aadhaar Number (of Managing Partner)', hint: 'Enter 12-digit Aadhaar number of the managing partner' };
    if (type === 'huf') return { label: 'Aadhaar Number (of Karta)', hint: 'Enter 12-digit Aadhaar number of the karta' };
    return { label: 'Aadhaar Number', hint: 'Enter 12-digit Aadhaar number (required for all UDYAM registrations)' };
  };

  const getCurrentStepFields = () => {
    let fields = formSchema.steps[currentStep].fields;

    if (currentStep === 'step2') {
      if (!fields.find(f => f.name === 'aadhaar_number')) {
        fields = [
          { name: 'aadhaar_number', id: 'txtAadhaar', type: 'text', label: 'Aadhaar Number', placeholder: 'Enter 12-digit Aadhaar Number', required: true, validation: { pattern: '', maxlength: '12', minlength: '12', regex: '^\\d{12}$' }, options: [] },
          ...fields
        ];
      }

      if (!fields.find(f => f.name === 'dob')) {
        const panIndex = fields.findIndex(f => f.name === 'pan_number');
        const dobField = { name: 'dob', id: 'txtDOB', type: 'date', label: 'Date of Birth', placeholder: 'Select Date of Birth', required: true, validation: { pattern: '', maxlength: '', minlength: '', regex: '' }, options: [] };
        if (panIndex > -1) {
          fields = [...fields.slice(0, panIndex), dobField, ...fields.slice(panIndex)];
        } else {
          fields = [dobField, ...fields];
        }
      }

      if (['private_limited', 'public_limited', 'llp', 'cooperative_society', 'society', 'trust'].includes(watchedBusinessType)) {
        if (!fields.find(f => f.name === 'gstin')) {
          fields.push({ name: 'gstin', id: 'txtGSTIN', type: 'text', label: 'GSTIN', placeholder: 'Enter 15-digit GSTIN', required: true, validation: { pattern: '', maxlength: '15', minlength: '15', regex: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$' }, options: [] });
        }
      }
    }

    return fields;
  };

  const currentStepData = { ...formSchema.steps[currentStep], fields: getCurrentStepFields() };
  const isStep1 = currentStep === 'step1';
  const aadhaarOverrides = getAadhaarOverrides();

  const rawTitle = currentStepData.title || '';
  const displayTitle = rawTitle.replace(/^Step\s*\d+\s*:\s*/i, '');

  return (
    <div className="udyam-form-container">
      <div className="form-header">
        <h1>UDYAM Registration</h1>
        <p>Ministry of Micro, Small and Medium Enterprises</p>
      </div>

      <div className="form-card">
        <div className="step-header">
          <h2>{displayTitle}</h2>
          <p>Please fill in the required information below</p>

          <div className="business-rules-info">
            <h4>📋 Business Rules</h4>
            <ul>
              <li>Aadhaar number shall be required for Udyam Registration.</li>
              <li>The Aadhaar number shall be of the proprietor in the case of a proprietorship firm, of the managing partner in the case of a partnership firm and of a karta in the case of a Hindu Undivided Family (HUF).</li>
              <li>In case of a Company or a Limited Liability Partnership or a Cooperative Society or a Society or a Trust, the organisation or its authorised signatory shall provide its GSTIN (as per applicability of CGST Act 2017 and as notified by the Ministry of MSME vide S.O. 1055(E) dated 05th March 2021) and PAN along with its Aadhaar number.</li>
            </ul>
          </div>
        </div>

        {message.text && (<div className={`message ${message.type}`}>{message.text}</div>)}

        <form onSubmit={handleSubmit(onSubmit)} className="udyam-form">
          {currentStepData.fields.map((field) => {
            const isAadhaarField = field.name === 'aadhaar_number';
            return (
              <FormField
                key={field.name}
                field={field}
                register={register}
                error={errors[field.name]}
                labelOverride={isAadhaarField ? aadhaarOverrides.label : undefined}
                hintOverride={isAadhaarField ? aadhaarOverrides.hint : undefined}
              />
            );
          })}

          <div className="form-actions">
            {!isStep1 && (
              <button type="button" onClick={() => { setCurrentStep('step1'); reset(); setMessage({ type: '', text: '' }); }} className="btn btn-secondary" disabled={submitting}>← Previous Step</button>
            )}
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <span>Submitting...</span> : isStep1 ? 'Validate Aadhar' : 'Complete Registration'}
            </button>
          </div>
        </form>
      </div>

      <div className="form-footer">
        <p>
          <strong>Note:</strong> This is a replica of the UDYAM registration form for educational purposes. For official registration, please visit{' '}
          <a href="https://udyamregistration.gov.in/UdyamRegistration.aspx" target="_blank" rel="noopener noreferrer">udyamregistration.gov.in</a>
        </p>
      </div>
    </div>
  );
};

export default UdyamForm;
