# OCR upload validation

The OCR upload endpoint accepts one file per request, limited to 5 MiB. The client-provided MIME type must be one of `application/pdf`, `image/jpeg`, or `image/png`.

After Multer writes the temporary file, the server checks its content signature before invoking OCR:
- PDF: `%PDF-` header within the first 1,024 bytes.
- JPEG: `FF D8 FF` leading bytes.
- PNG: the eight-byte PNG signature.

The declared MIME type must match the detected signature. Unsupported MIME types and mismatched/invalid signatures are rejected; oversized uploads return HTTP 413. Temporary files are deleted after processing and on signature rejection or OCR failure.

## Security boundary

Magic-byte checks detect common MIME spoofing but do not establish that a document is safe to parse. They are not malware scanning, PDF structural validation, or protection against every polyglot file. The endpoint currently has no antivirus scanner integration; uploaded documents should not be treated as malware-scanned.
