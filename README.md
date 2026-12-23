# Freelance Dashboard

Personal, mobile-first dashboard to track freelance projects: clients, payments and what is left to collect,
links, encrypted credentials, support tickets, change requests, time and files.

Stack: React (Vite) · Supabase (Postgres, Auth, Storage) · Vercel.

![Home](docs/home.png)

| Projects | Money |
| --- | --- |
| ![Projects](docs/projects.png) | ![Money](docs/money.png) |

| Project payments | On your phone |
| --- | --- |
| ![Project](docs/project.png) | <img src="docs/mobile.png" width="260" alt="Mobile"> |

## Run locally

```bash
cp .env.example .env.local   # Supabase URL + publishable key
npm install
npm run dev
```

## Notes

- Row Level Security is on for every table; each row belongs to the signed-in user.
- Credential secrets are encrypted in the browser (AES-GCM, PBKDF2 key from your vault passphrase) before storage.
- Files go to the private `project-files` storage bucket under `<user_id>/<project_id>/`.
