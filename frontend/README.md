# FLUXION Frontend

This directory is reserved for the future FLUXION frontend.

A frontend application can be added here independently (for example, React + Vite + TypeScript) without mixing frontend dependencies or build output with the Java backend.

Suggested future structure:

```text
frontend/
├── public/
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   ├── hooks/
│   └── types/
├── package.json
└── README.md
```

The frontend should communicate with the backend API exposed by the Spring Boot application. Keep frontend environment variables and credentials out of version control.
