# HealthGrid Backend: Features, Implementation, and Architecture

This document provides a comprehensive overview of the Node.js backend developed for the HealthGrid platform, focusing on the migration to PostgreSQL, the new 'Doctor-Patient' data model, and the expanded clinical features.

---

## 1. Core Features

### 🔐 Authentication & Role-Based Access
- **Unified Login**: A single `/api/auth/login` endpoint that automatically distinguishes between Doctors and Patients based on their unique identifiers (`email` for doctors, `health_id` for patients).
- **JWT Middleware**: Secure, token-based authentication used to protect clinical records and patient data.
- **Provider/Patient Scoping**: Strict enforcement of data ownership. Doctors can only see patients assigned to them or those who have granted access via the `AccessRequest` workflow.

### 🏥 Patient & Record Management
- **Clinical Entries**: Structured storage for vitals, lab results, and chronic conditions.
- **Timeline Entries**: A chronological history of medical events, including consultations, vaccinations, and prescriptions.
- **Detailed Profiles**: Aggregated views combining demographic data with complete clinical and timeline histories.

### 🤝 Access Control (Record Sharing)
- **Request Workflow**: Doctors can search for any patient and send an `AccessRequest`.
- **Approval System**: Once a request is approved (simulating patient consent), the doctor is granted full viewing and management rights for that patient's clinical data.
- **Access Map**: Real-time checking of access status (None, Pending, Approved) during search.

### 🔍 Search & AI Assistance
- **Global Patient Search**: Search for patients by name or Health ID with integrated access status indicators.
- **Clinical AI Agent**: A patient-aware assistant that parses medical records to provide summaries and answer specific queries about a patient's health trends.
- **General AI Assistant**: A clinical knowledge base for verifying medical guidelines and drug interactions.

### 📄 AI-Powered OCR (Expanded)
- **Automated Extraction**: Scans medical documents to extract:
  - Doctor and Facility names.
  - Visit dates and Diagnoses.
  - Detailed Medication lists (including dosage and duration).
  - Symptoms, Allergies, and Lab Results.
- **Auto-Seeding**: Extracted data is automatically converted into structured `ClinicalEntry` and `TimelineEntry` records upon upload.

---

## 2. Implementation Details

### Tech Stack
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL (hosted on Neon)
- **ORM**: Sequelize (for schema management and query abstraction)
- **Security**: JWT for tokens, `bcryptjs` for password hashing, and `dotenv` for configuration.

### Data Models (Sequelize)
- **Doctor**: `id`, `name`, `email`, `password_hash`, `created_at`.
- **Patient**: `id`, `health_id`, `name`, `password_hash`, `dob`, `gender`, `blood_group`, `doctor_id`.
- **AccessRequest**: `id`, `doctor_id`, `patient_id`, `status` (Requested/Approved), `requested_at`.
- **ClinicalEntry**: `id`, `patient_id`, `category`, `parameter`, `value`, `status`, `recorded_at`.
- **TimelineEntry**: `id`, `patient_id`, `type`, `title`, `description`, `doctor_name`, `facility`, `date`.

### Database Synchronization
- **Migration Strategy**: Uses `sequelize.sync({ force: true })` during the development/hackathon phase to ensure the schema matches the latest requirements.
- **Auto-Seeding**: The `initDB()` function populates the database with demo credentials and complex medical histories for testing.

---

## 3. Architecture

### Folder Structure
```text
backend-js/
├── models.js          # Sequelize model definitions and associations
├── db.js              # Database connection logic
├── index.js           # Main entry point, router mounting, and seeding
├── routers/           # API Endpoint handlers
│   ├── auth.js        # Login/Signup logic
│   ├── patients.js    # Patient data and clinical management
│   ├── access.js      # Record sharing and consent workflow
│   ├── search.js      # Global patient lookup
│   ├── ai.js          # Agent and Chat placeholders
│   └── ocr.js         # Document processing and data mapping
└── services/          # Business logic and external integrations
    └── ocrService.js  # Mock OCR extraction logic
```

### Request Flow
1. **Request**: Incoming HTTP request reaches `index.js`.
2. **Middleware**: `authMiddleware.js` verifies the JWT and attaches `userId` and `userType` to the request object.
3. **Routing**: The request is routed to the specific handler based on the `/api` path.
4. **Data Layer**: Routers interact with Sequelize models to fetch or persist data in PostgreSQL.
5. **Response**: JSON response is returned to the client (Flutter app or Web dashboard).

### Access Control Logic
The `Patient` list is fetched using a scoped query:
```javascript
// Example Logic
patients = Patient.findAll({
  where: {
    [Op.or]: [
      { doctor_id: req.userId }, // Primary Doctor
      { id: { [Op.in]: approvedPatientIds } } // Approved Access Requests
    ]
  }
});
```

---

## 4. API Endpoints Summary

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| POST | `/api/auth/login` | Log in as Doctor or Patient |
| GET | `/api/patients` | List all accessible patients |
| GET | `/api/patients/:id` | Get full clinical profile |
| POST | `/api/access/request`| Request access to patient records |
| POST | `/api/access/approve/:id` | Grant access to a doctor |
| POST | `/api/ocr/upload` | Upload document for field extraction |
| POST | `/api/ai/agent` | Patient-aware AI assistant |
| GET | `/api/health` | System status check |
