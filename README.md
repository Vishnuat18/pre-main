# Predictive Device Maintenance and Service Management System

A simple system that registers laptops and desktops, monitors their health, predicts the risk with a machine learning model, and manages maintenance requests.

**Stack**

| Part | Technology |
| --- | --- |
| Backend | Java 25, Spring Boot 3.5, Spring Data JPA |
| Frontend | React 18, JavaScript, CSS (Vite) |
| Database | MySQL 8 |
| AI model | Python 3, scikit-learn (Random Forest) |
| Tools | Antigravity, Postman, Git and GitHub |

**Five modules**

1. Device management — register, edit, delete, list devices.
2. Health monitoring — CPU, RAM, disk and temperature.
3. AI prediction — Healthy, Warning or Critical, plus a health score.
4. Service management — create requests, view issues, update status.
5. Dashboard — total devices, risk mix, open work.

---

## 1. Folder structure

```
predictive-maintenance/
├── frontend/                  React application (Vite)
│   └── src/
│       ├── pages/             Dashboard, Devices, Health, Prediction, Service
│       ├── components/        Shared UI parts
│       ├── api.js             API client (falls back to demo data)
│       ├── demo.js            In-memory demo data
│       └── styles.css         All styles (responsive)
├── backend/                   Spring Boot application
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd        Maven wrapper (no Maven install needed)
│   ├── src/test/java/com/pdm/ API tests (run with ./mvnw test)
│   └── src/main/java/com/pdm/
│       ├── controller/        REST endpoints
│       ├── service/           Business logic and AI call
│       ├── entity/            Device, DeviceReading, ServiceRequest
│       ├── repository/        Spring Data JPA repositories
│       ├── dto/               Request and response objects
│       ├── exception/         Error handling
│       └── config/            CORS
├── ai-model/
│   ├── dataset.csv            Training data (900 rows)
│   ├── generate_dataset.py    Creates dataset.csv
│   ├── train.py               Trains the model, writes model.pkl
│   ├── predict.py             Called by Spring Boot
│   └── model.pkl              Trained model (included)
├── device-monitor/
│   └── monitor.py             Sends real readings to the backend
├── docs/
│   ├── final-output.html      Final screens + workflows, open in a browser
│   └── postman_collection.json
└── README.md
```

---

## 2. Install the software (step 1)

You said Java 25, MySQL and Python are installed. Check them:

```bash
java -version
python --version
mysql --version
node --version
npm --version
```

You also need:

1. **Node.js 18 or newer** (for React).
2. **Antigravity** — open the project folder in it.

You do not need to install Maven. The backend has the Maven wrapper: `mvnw` for Linux and macOS, `mvnw.cmd` for Windows. It downloads Maven 3.9.9 on the first run.

Commands for Windows: use `mvnw.cmd` in place of `./mvnw`.

If Linux or macOS says "Permission denied", run `chmod +x mvnw` one time in the `backend` folder.

---

## 3. Create the database (step 3)

Start MySQL, then run:

```sql
CREATE DATABASE predictive_maintenance
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

The tables are created automatically by Hibernate when the backend starts.

The backend reads the database connection from three environment variables:

| Variable | Use | Local default |
| --- | --- | --- |
| `DB_URL` | MySQL address and database name | `jdbc:mysql://localhost:3306/predictive_maintenance?...` |
| `DB_USERNAME` | MySQL user name | `root` |
| `DB_PASSWORD` | MySQL password | `root` |

`backend/src/main/resources/application.properties` holds only the local defaults. It has no real password. The file looks like this:

```properties
spring.datasource.url=${DB_URL:jdbc:mysql://localhost:3306/predictive_maintenance?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC}
spring.datasource.username=${DB_USERNAME:root}
spring.datasource.password=${DB_PASSWORD:root}
```

If your local MySQL user is `root` with password `root`, do nothing. The backend works with the defaults.

If your user name or password is different, set the variables before you start the backend. Linux and macOS:

```bash
export DB_USERNAME=root
export DB_PASSWORD=your-password
# Optional: DB_URL='jdbc:mysql://localhost:3306/predictive_maintenance?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC'
```

Windows (Command Prompt):

```bat
set DB_USERNAME=root
set DB_PASSWORD=your-password
```

Windows (PowerShell):

```powershell
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your-password"
```

Do not put a real password in `application.properties`, and do not commit it. Use environment variables on every computer and on a server.

---

## 4. Train the AI model (steps 8 and 9)

Open a terminal in `ai-model/`:

```bash
cd ai-model
pip install -r requirements.txt
python train.py
```

`model.pkl` is already included. Run `train.py` again only if you change `dataset.csv`.

Test the model by hand:

```bash
python predict.py "{\"cpu_usage\": 82, \"ram_usage\": 75, \"disk_usage\": 70, \"temperature\": 68}"
```

Example output:

```json
{"risk": "WARNING", "health_score": 41, "confidence": 0.625, "message": "Usage is high. Check the running programs and clean the device."}
```

The training run in this project reached **97.2% accuracy** on 900 rows.

### How Java calls Python

`AiPredictionClient.java` starts this command:

```
python ../ai-model/predict.py {"cpu_usage":82,"ram_usage":75,"disk_usage":70,"temperature":68}
```

Change the paths in `application.properties` when your Python is not on `PATH`:

```properties
app.ai.python-command=python
app.ai.script-path=../ai-model/predict.py
```

If the model cannot run, the backend uses built-in rules and marks the result `RULE BASED`. The app still works.

---

## 5. Start the backend (steps 2, 4, 5, 9, 10)

```bash
cd backend
./mvnw spring-boot:run     # Windows: mvnw.cmd spring-boot:run
```

The API starts at `http://localhost:8080/api`. Test it:

```bash
curl http://localhost:8080/api/status
curl http://localhost:8080/api/devices
```

In Antigravity: open `backend/pom.xml`, let it load as a Maven project, then run `PdmsApplication`.

### API endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/devices` | List devices with latest risk |
| GET | `/api/devices/{id}` | One device |
| POST | `/api/devices` | Register device |
| PUT | `/api/devices/{id}` | Edit device |
| DELETE | `/api/devices/{id}` | Delete device and its data |
| POST | `/api/devices/{id}/readings` | Save a health reading |
| GET | `/api/devices/{id}/readings` | Last 20 readings |
| GET | `/api/devices/{id}/readings/latest` | Latest reading |
| GET | `/api/readings/latest` | Latest readings of all devices |
| GET | `/api/predictions` | AI risk for all devices |
| GET | `/api/predictions/{id}` | AI risk for one device |
| GET | `/api/services` | List maintenance requests |
| GET | `/api/devices/{id}/services` | Requests of one device |
| POST | `/api/devices/{id}/services` | Create a request |
| PUT | `/api/services/{id}` | Edit a request |
| PATCH | `/api/services/{id}/status` | Change only the status |
| DELETE | `/api/services/{id}` | Delete a request |
| GET | `/api/dashboard/stats` | Dashboard numbers |

Sample device body:

```json
{
  "deviceName": "LAB-LAPTOP-01",
  "hostname": "lab-lt-01",
  "deviceType": "LAPTOP",
  "manufacturer": "Dell",
  "model": "Latitude 5440",
  "serialNumber": "DL-5440-1001",
  "location": "Computer Lab A",
  "ownerName": "Nimal Perera",
  "osVersion": "Windows 11 Pro",
  "status": "ACTIVE"
}
```

Sample reading body:

```json
{ "cpuUsage": 81, "ramUsage": 84, "diskUsage": 91, "temperature": 74 }
```

---

## 6. Start the frontend (steps 5 and 6)

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. Vite sends `/api` to `http://localhost:8080` (see `vite.config.js`).

Build for production:

```bash
npm run build
```

**Demo mode:** if the backend is not running, the app uses demo data from `src/demo.js`. The sidebar shows "Demo data". Every screen and button works. Start the backend and refresh to get live data.

---

## 7. Send real device readings (step 7)

```bash
cd device-monitor
pip install -r requirements.txt
python monitor.py --device-id 1
```

Send one reading every 60 seconds:

```bash
python monitor.py --device-id 1 --interval 60
```

Options:

| Option | Meaning |
| --- | --- |
| `--device-id 1` | The device id shown in the app |
| `--api http://localhost:8080/api` | Backend address |
| `--interval 60` | Seconds between readings |
| `--once` | Send one reading and stop |

Temperature is shown only when the operating system reports it. On many laptops, Windows needs an extra tool, so the value is empty and the model uses 45 °C as a neutral value.

---

## 8. Test with Postman

Import `docs/postman_collection.json`. It has requests for every endpoint. Set the collection variable `baseUrl` to `http://localhost:8080/api`.

Run the requests in this order:

1. `Status`
2. `Create device`
3. `Add reading`
4. `Get predictions`
5. `Create service request`
6. `Update service status`
7. `Dashboard stats`

---

## 9. Open the HTML output page

Open `docs/final-output.html` in a browser. It shows:

- the five final screens, with a **Desktop / Mobile** switch;
- the complete workflows: user steps, architecture, prediction flow, service states, API table, folders and run order.

No server is needed. The file works offline.

---

## 10. Push to GitHub (step 11)

```bash
cd predictive-maintenance
git init
git add .
git commit -m "Predictive device maintenance and service management system"
git branch -M main
git remote add origin https://github.com/<your-user>/<your-repo>.git
git push -u origin main
```

Do not commit `.venv`, `node_modules`, `target` or `dist`. The `.gitignore` file already excludes them.

---

## 11. Confirm the backend works on your computer

1. Start MySQL and create the database (section 3).
2. Set your MySQL user name and password in the `DB_USERNAME` and `DB_PASSWORD` environment variables (section 3). If your local MySQL uses `root` / `root`, you can skip this step.
3. Build the backend:

   ```bash
   cd backend
   ./mvnw -DskipTests package     # Windows: mvnw.cmd -DskipTests package
   ```

   You must see `BUILD SUCCESS`.

4. Start it:

   ```bash
   ./mvnw spring-boot:run     # Windows: mvnw.cmd spring-boot:run
   ```

   You must see `Started PdmsApplication ...` and `Tomcat started on port 8080`.

5. Open a second terminal and run these commands in order. Each one must return the shown result:

   ```bash
   curl http://localhost:8080/api/status
   # {"status":"UP","service":"Predictive Maintenance API"}

   curl -X POST http://localhost:8080/api/devices \
     -H "Content-Type: application/json" \
     -d "{\"deviceName\":\"LAB-LAPTOP-01\",\"deviceType\":\"LAPTOP\",\"serialNumber\":\"DL-1\"}"
   # 201, the new device with an id

   curl -X POST http://localhost:8080/api/devices/1/readings \
     -H "Content-Type: application/json" \
     -d "{\"cpuUsage\":81,\"ramUsage\":84,\"diskUsage\":91,\"temperature\":74}"
   # 201, the saved reading

   curl http://localhost:8080/api/predictions/1
   # risk CRITICAL, healthScore 24, source AI MODEL

   curl http://localhost:8080/api/dashboard/stats
   # totalDevices 1, criticalDevices 1
   ```

   If `source` is `RULE BASED`, the backend cannot start Python. Fix `app.ai.python-command` and `app.ai.script-path`.

6. If these commands pass, the backend and the database are correct. Then start the frontend (section 6).

## 12. Run the tests

```bash
cd backend
./mvnw test     # Windows: mvnw.cmd test
```

The tests use an in-memory H2 database, so MySQL does not need to run for this step. The Python model is mocked, so the tests also run without Python.

Expected result: `Tests run: 26, Failures: 0, Errors: 0, Skipped: 0` and `BUILD SUCCESS`.

| Test class | What it checks |
| --- | --- |
| `DeviceApiTest` | Create, read, update and delete devices. Validation, duplicate serial number, 404 and bad JSON. |
| `ReadingApiTest` | Save readings, latest reading, history order, values above 100, unknown device. |
| `ServiceApiTest` | Create requests, list them, OPEN to IN_PROGRESS to RESOLVED and back, invalid status. |
| `PredictionFallbackTest` | Rule-based risk when the model is missing: Healthy, Warning, Critical, and the API answer. |

The test settings are in `backend/src/test/resources/application.properties`. They do not change your real database settings.

## 13. Troubleshooting

| Problem | Fix |
| --- | --- |
| `Communications link failure` | MySQL is not running, or the `DB_URL`, `DB_USERNAME` or `DB_PASSWORD` values are wrong. |
| `Access denied for user 'root'` | Set `DB_USERNAME` and `DB_PASSWORD` to your MySQL login, or change the defaults in `application.properties` for your computer only. |
| Port 8080 already in use | Change `server.port`, and the proxy target in `vite.config.js`. |
| Frontend says "Demo data" | Start the backend. Check `http://localhost:8080/api/status`. |
| Prediction says `RULE BASED` | Check `python` and `../ai-model/predict.py` with the command in `application.properties`. |
| `model.pkl was not found` | Run `python train.py` in `ai-model/`. |
| Disk usage is 100% in monitor | The script reads the root disk. Change `disk_root` in `monitor.py` if needed. |
| Temperature is empty | The OS does not give the sensor value. This is normal. |

---

## 14. Design and rules

- Risk levels: `HEALTHY`, `WARNING`, `CRITICAL`.
- Health score: 0 to 100. Higher is better.
- The dashboard uses a fast rule score. The AI page calls the Python model.
- Device status: `ACTIVE`, `INACTIVE`, `UNDER_MAINTENANCE`.
- Service status: `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`.
- Priority: `LOW`, `MEDIUM`, `HIGH`, `URGENT`.
- Deleting a device also deletes its readings and requests.
- The layout is responsive: one column under 720px, two columns under 1024px, full grids on desktop.
