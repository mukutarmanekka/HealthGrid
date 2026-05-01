# HealthGrid

HealthGrid is an MVP of an India-centric National Health OS Mobile Application. It acts as a comprehensive, citizen-facing portal to manage health identities, securely access medical records, share data dynamically via QR codes, and maintain privacy consent logs.

## Features

- **Onboarding & Auth:** Secure Aadhaar/Email login with JWT stored via `flutter_secure_storage`.
- **Home Dashboard:** Displays personalized health metrics, recent records, and critical alerts.
- **Digital Health Vault:** View all medical records categorized (Prescriptions, Lab Reports, etc.) in a timeline format.
- **Add Record (AI-OCR Ready):** Upload records using the camera or gallery. The backend supports OCR workflows to extract structured data (mock implementation included).
- **Dynamic QR Sharing:** Generate time-limited, revokable QR codes to securely share medical history with healthcare providers.
- **Alerts & Scanning:** View local health alerts (e.g., Dengue proximity warnings) via simulated active monitoring.
- **Privacy Controls:** Manage consent and view audit logs of who accessed your medical records.

---

## Tech Stack

- **Frontend:** Flutter (Dart) using Riverpod (state management), Dio (networking), and GoRouter.
- **Backend:** Node.js (Express) with Sequelize ORM and SQLite (local development).
- **Security:** AES-256 encrypted QR tokens, JWT for auth, and Android encryptedSharedPreferences for token persistence.

---

## Getting Started

### Prerequisites

Ensure you have the following installed on your system:
- **[Flutter SDK](https://docs.flutter.dev/get-started/install)** (v3.0.0 or later)
- **[Node.js](https://nodejs.org/)** (v18.0.0 or later)
- **Git**

### 1. Backend Setup

1. Navigate to the `backend-js` directory:
   ```bash
   cd backend-js
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Initialize the environment:
   The backend automatically connects to a local SQLite database (`healthgrid.sqlite`). To run it:
   ```bash
   npm start
   # Or use `node index.js`
   ```
   *The server runs on `http://localhost:8000` by default. Note: The SQLite database initializes automatically with necessary tables.*

### 2. Frontend Setup

1. Return to the root project directory:
   ```bash
   cd ..
   ```
2. Fetch Flutter dependencies:
   ```bash
   flutter pub get
   ```
3. Create the environment configuration:
   A `.env.example` file is provided. Create your own `.env` file in the root directory:
   ```bash
   cp .env.example .env
   ```
   *Ensure the `API_BASE_URL` in `.env` is set correctly for your emulator/device (e.g., `http://10.0.2.2:8000/api` for Android Emulators, `http://localhost:8000/api` for iOS/Web).*

### 3. Running the Project

1. Start your preferred emulator or connect a physical device.
2. Run the Flutter application:
   ```bash
   flutter run
   ```

---

## Important Architecture Notes

- **API Security (MVP):** The current Node.js backend is designed as an MVP for demonstration purposes. It lacks robust input validation and rate-limiting. For a production deployment, refer to the notes in `backend-js/index.js`.
- **OCR Implementation:** The `/api/ocr/upload` endpoint provides a mock structured response to demonstrate the UI flow of AI-assisted data entry. It needs integration with a real OCR service like AWS Textract or Google Cloud Vision.
- **Proximity Alerts:** The Alerts tab relies on static or randomized data. True real-time alerts require integrating native geolocation or BLE functionalities.
- **Consent Logs:** While the UI is implemented to view audit logs, the backend requires a robust ledger or schema update for persistent, user-controlled privacy settings.

## License

This project is licensed under the MIT License.
