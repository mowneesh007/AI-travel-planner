# TravelAI

An AI-powered travel planning application that generates personalised, day-by-day itineraries based on your destination, dates, group size, budget, and interests.

---

## Project structure

```
AI travel planner/
├── frontend/
│   ├── index.html       # Main page — all sections
│   ├── style.css        # Design system and component styles
│   └── script.js        # Form handling, API calls, results rendering
├── backend/
│   ├── main.py          # FastAPI application entry point
│   ├── planner.py       # AI itinerary generation logic
│   └── requirements.txt # Python dependencies
├── .env                 # API keys (not committed)
└── README.md
```

---

## Frontend

A fully responsive static site with no build step required.

**Stack**
- Vanilla HTML / CSS / JavaScript
- [Font Awesome 6](https://fontawesome.com) — icon library
- [Fraunces](https://fonts.google.com/specimen/Fraunces) + [DM Sans](https://fonts.google.com/specimen/DM+Sans) via Google Fonts
- [Unsplash](https://unsplash.com) — destination photography

**Sections**
| Section | Description |
|---|---|
| Navbar | Sticky, transparent on hero, solid on scroll, responsive hamburger |
| Hero | Full-viewport image background, left-aligned headline, stat row |
| Destinations | Photo grid — click any card to pre-fill the destination field |
| Features | What the planner provides, described specifically |
| How it works | 3-step numbered sequence |
| Planner form | Destination, dates, group size, budget, travel style, interests, notes |
| Results panel | Displays the AI-generated itinerary with copy and print actions |
| Testimonials | User reviews |
| Footer | Links, social icons |

**Run locally**

```bash
cd frontend
python -m http.server 3000
```

Then open `http://localhost:3000`.

---

## Backend

> The backend files (`main.py`, `planner.py`, `requirements.txt`) are scaffolded and ready to implement.

The frontend posts to `POST http://localhost:8000/plan` with the following JSON body:

```json
{
  "destination": "Tokyo, Japan",
  "origin": "London, UK",
  "start_date": "2027-03-10",
  "end_date": "2027-03-17",
  "travelers": "2",
  "budget": 3000,
  "travel_style": "comfort",
  "interests": ["food", "culture", "history"],
  "notes": "Vegetarian meals preferred."
}
```

Expected response shape:

```json
{
  "itinerary": "## Day 1 — Arrival in Tokyo\n..."
}
```

The itinerary string supports basic Markdown (headings, bold, lists) and is rendered in the results panel.

**Recommended stack**
- [FastAPI](https://fastapi.tiangolo.com) for the API server
- [Anthropic Python SDK](https://github.com/anthropics/anthropic-sdk-python) or OpenAI SDK for the AI model
- [Uvicorn](https://www.uvicorn.org) as the ASGI server

**Install dependencies**

```bash
cd backend
pip install -r requirements.txt
```

**Start the server**

```bash
uvicorn main:app --reload --port 8000
```

**Environment variables**

Create a `.env` file in the project root (already in `.gitignore`):

```env
ANTHROPIC_API_KEY=your_key_here
# or
OPENAI_API_KEY=your_key_here
```

---

## Development setup

1. Clone the repository
2. Start the frontend server:
   ```bash
   cd frontend && python -m http.server 3000
   ```
3. Implement `backend/planner.py` with your chosen AI provider
4. Start the backend:
   ```bash
   cd backend && uvicorn main:app --reload --port 8000
   ```
5. Open `http://localhost:3000`

---

## Roadmap

- [ ] Implement backend AI itinerary generation
- [ ] Add streaming response support (stream itinerary as it generates)
- [ ] PDF export
- [ ] Save and share itinerary links
- [ ] Multi-city trip planning
- [ ] Flight and hotel search API integration

---

## License

MIT
