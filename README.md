# fluffygamenights

An online board-game store for game nights, built for the EECS 4413 team project.

- `frontend/`: React + Vite + TypeScript SPA (served by nginx, which proxies `/api`)
- `backend/`: Spring Boot 3 (Java 21) API
- `payment-service/`: mock payment web service
- `contracts/`: OpenAPI contract
- `postman/`: API test collections (Newman)
- `docs/`: spec, report and demo material

## Run

```sh
cp .env.example .env
docker compose up --build
```

Then open http://localhost:8088. The Mailpit inbox is at http://localhost:8025.

Frontend hot reload: with the stack running, `cd frontend && npm install && npm run dev`. Vite proxies `/api` to the stack at port 8088.

This app runs privately (Docker, self-hosted only). The product images are publisher box art and are used only for this course project, so the app is not deployed publicly.
