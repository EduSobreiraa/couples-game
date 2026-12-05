# Django API with a React client

The app uses Django REST Framework for the backend and React for the browser client. Django was chosen over FastAPI to reach a usable app sooner with built-in account and database support, while React keeps the interface separate for the selected browser experience. The tradeoff is maintaining a separate frontend toolchain and API integration.

## Deployment

The app is packaged as one Docker service: Vite builds React assets, and Django serves the built page and API from one origin. This avoids a second frontend service and cross-origin API configuration. SQLite remains the local default; production uses PostgreSQL by setting `DATABASE_URL`.

AWS is the initial hosting target because the project owner has credits through October 2027. Use EC2 for the app and RDS PostgreSQL for the database to get a working deployment without operating PostgreSQL on the app server. Set a billing alert and monitor credit usage. If credits run out, decide then whether to pay for AWS or migrate to Oracle Always Free.
