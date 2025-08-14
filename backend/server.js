const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { PrismaClient } = require("./generated/prisma");

const app = express();
const prisma = new PrismaClient();
app.use(cors());
app.use(express.json());

let formSchema = null;
try {
  const schemaPath = path.join(__dirname, "../scraped_schema/form_schema.json");
  const schemaData = fs.readFileSync(schemaPath, "utf8");
  formSchema = JSON.parse(schemaData);
  console.log("Form schema loaded successfully");
} catch (error) {
  console.error("Error loading form schema:", error);
  formSchema = {
    steps: {
      step1: {
        title: "Step 1: Aadhaar + OTP Validation",
        fields: [
          { name: "aadhaar_number", id: "txtAadhaar", type: "text", label: "Aadhaar Number", placeholder: "Enter 12-digit Aadhaar Number", required: true, validation: { pattern: "", maxlength: "12", minlength: "12", regex: "^\\d{12}$" }, options: [] },
          { name: "mobile_number", id: "txtMobile", type: "tel", label: "Mobile Number", placeholder: "Enter 10-digit Mobile Number", required: true, validation: { pattern: "", maxlength: "10", minlength: "10", regex: "^[6-9]\\d{9}$" }, options: [] },
          { name: "otp", id: "txtOTP", type: "text", label: "OTP", placeholder: "Enter OTP received on mobile", required: true, validation: { pattern: "", maxlength: "6", minlength: "6", regex: "^\\d{6}$" }, options: [] }
        ]
      },
      step2: {
        title: "Step 2: PAN Validation",
        fields: [
          { name: "dob", id: "txtDOB", type: "date", label: "Date of Birth", placeholder: "Select Date of Birth", required: true, validation: { pattern: "", maxlength: "", minlength: "", regex: "" }, options: [] },
          { name: "pan_number", id: "txtPAN", type: "text", label: "PAN Number", placeholder: "Enter PAN Number", required: true, validation: { pattern: "", maxlength: "10", minlength: "10", regex: "^[A-Z]{5}[0-9]{4}[A-Z]{1}$" }, options: [] },
          { name: "business_name", id: "txtBusinessName", type: "text", label: "Business/Organization Name", placeholder: "Enter Business Name", required: true, validation: { pattern: "", maxlength: "100", minlength: "2", regex: "" }, options: [] },
          { name: "business_type", id: "ddlBusinessType", type: "select", label: "Type of Organization", placeholder: "Select Business Type", required: true, validation: { pattern: "", maxlength: "", minlength: "", regex: "" }, options: [ { value: "proprietorship", text: "Proprietorship" }, { value: "partnership", text: "Partnership" }, { value: "huf", text: "Hindu Undivided Family (HUF)" }, { value: "private_limited", text: "Private Limited Company" }, { value: "public_limited", text: "Public Limited Company" }, { value: "llp", text: "Limited Liability Partnership" }, { value: "cooperative_society", text: "Cooperative Society" }, { value: "society", text: "Society" }, { value: "trust", text: "Trust" } ] }
        ]
      }
    }
  };
}

const validateField = (field, value) => {
  const errors = [];
  if (field.required && (!value || value.toString().trim() === "")) {
    errors.push(`${field.label} is required`);
    return errors;
  }
  if (!value || value.toString().trim() === "") {
    return errors;
  }
  if (field.validation.minlength && value.length < parseInt(field.validation.minlength)) {
    errors.push(`${field.label} must be at least ${field.validation.minlength} characters`);
  }
  if (field.validation.maxlength && value.length > parseInt(field.validation.maxlength)) {
    errors.push(`${field.label} must be at most ${field.validation.maxlength} characters`);
  }
  if (field.validation.regex && field.validation.regex !== "") {
    const regex = new RegExp(field.validation.regex);
    if (!regex.test(value)) {
      if (field.name === "aadhaar_number") errors.push("Please enter a valid 12-digit Aadhaar number");
      else if (field.name === "mobile_number") errors.push("Please enter a valid 10-digit mobile number starting with 6-9");
      else if (field.name === "otp") errors.push("Please enter a valid 6-digit OTP");
      else if (field.name === "pan_number") errors.push("Please enter a valid PAN number (e.g., ABCDE1234F)");
      else if (field.name === "gstin") errors.push("Please enter a valid 15-digit GSTIN");
      else errors.push(`${field.label} format is invalid`);
    }
  }
  return errors;
};

const validateFormData = (data, step) => {
  const errors = [];
  const stepFields = formSchema.steps[step].fields;
  for (const field of stepFields) {
    const fieldValue = data[field.name];
    const fieldErrors = validateField(field, fieldValue);
    errors.push(...fieldErrors);
  }
  if (step === "step2") {
    const businessType = data.business_type;
    const aadhaarNumber = data.aadhaar_number;
    const panNumber = data.pan_number;
    const gstin = data.gstin;
    if (!aadhaarNumber) errors.push("Aadhaar number is required for UDYAM registration");
    if (!panNumber) errors.push("PAN number is required for UDYAM registration");
    if (["private_limited", "public_limited", "llp", "cooperative_society", "society", "trust"].includes(businessType)) {
      if (!gstin) errors.push("GSTIN is required for Company, LLP, Cooperative Society, Society, or Trust");
    }
  }
  return errors;
};

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "Server is running", timestamp: new Date().toISOString() });
});

app.get("/api/schema", (req, res) => {
  res.json({ success: true, data: formSchema });
});

app.post("/api/submit", async (req, res) => {
  try {
    const { step, data } = req.body;
    if (!step || !data) return res.status(400).json({ success: false, error: "Step and data are required" });
    if (!formSchema.steps[step]) return res.status(400).json({ success: false, error: "Invalid step" });

    const validationErrors = validateFormData(data, step);
    if (validationErrors.length > 0) return res.status(400).json({ success: false, error: "Validation failed", details: validationErrors });

    if (step === "step1") {
      const record = await prisma.udyamRegistration.upsert({
        where: { aadhaarNumber: data.aadhaar_number },
        update: { mobileNumber: data.mobile_number, otp: data.otp, step1Completed: true },
        create: { aadhaarNumber: data.aadhaar_number, mobileNumber: data.mobile_number, otp: data.otp, step1Completed: true }
      });
      return res.json({ success: true, message: "Step 1 completed successfully", data: { id: record.id, step1Completed: true } });
    }

    if (step === "step2") {
      const existing = await prisma.udyamRegistration.findFirst({ where: { aadhaarNumber: data.aadhaar_number } });
      if (!existing || !existing.step1Completed) return res.status(400).json({ success: false, error: "Step 1 must be completed first" });
      const dobValue = data.dob ? new Date(data.dob) : null;
      const updated = await prisma.udyamRegistration.update({
        where: { id: existing.id },
        data: {
          panNumber: data.pan_number,
          businessName: data.business_name,
          businessType: data.business_type,
          dob: dobValue,
          step2Completed: true,
          isCompleted: true
        }
      });
      return res.json({ success: true, message: "Registration completed successfully", data: { id: updated.id, step2Completed: true, isCompleted: true } });
    }

    return res.status(400).json({ success: false, error: "Unsupported step" });
  } catch (e) {
    console.error("Error processing submission:", e);
    res.status(500).json({ success: false, error: "Internal server error" });
  }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;
