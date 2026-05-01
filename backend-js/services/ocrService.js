class OCRService {
  async processDocument(filepath) {
    // Mock OCR processing
    await new Promise(resolve => setTimeout(resolve, 2000));
    return {
      text: "MOCK OCR TEXT",
      extracted_data: {
        doctor_name: "Dr. Vinay Sharma",
        hospital_name: "HealthGrid Clinic",
        visit_date: "2026-03-25",
        symptoms: "Fever, cough, body ache",
        diagnosis: "Upper Respiratory Infection",
        medicines: [
          { name: "Paracetamol", dosage: "500mg", duration: "3 days" },
          { name: "Azithromycin", dosage: "250mg", duration: "5 days" }
        ],
        lab_results: [
          { test: "WBC Count", result: "11,000 cells/mcL", status: "High" }
        ],
        allergies: ["None reported"],
        vaccinations: ["Flu Shot (2025)"],
        chronic_diseases: ["None"]
      },
      confidence: 0.95
    };
  }
}

module.exports = new OCRService();
