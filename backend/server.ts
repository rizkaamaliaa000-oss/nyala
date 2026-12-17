import "dotenv/config"; // HARUS import pertama
import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import { errorHandler } from "./src/middleware/errorHandler";
import authRoutes from "./src/routes/auth.routes";
import usersRoutes from "./src/routes/users.routes";
import scoringRoutes from "./src/routes/scoring.routes";
import publicRoutes from "./src/routes/public.routes";
import applicationsRoutes from "./src/routes/applications.routes";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(morgan("dev"));
app.use(helmet());
app.use(cors({ origin: (process.env.FRONTEND_URL || "http://localhost:5173").split(","), credentials: true }));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/scoring", scoringRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/applications", applicationsRoutes);

app.use(errorHandler); // HARUS paling bawah

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
