import multer from "multer";

export const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "application/pdf"];

const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 3 },
  fileFilter: (req, file, cb) =>
    ALLOWED.includes(file.mimetype) ? cb(null, true) : cb(new Error("Format file harus JPG, PNG, atau PDF")),
}).fields([
  { name: "sktm", maxCount: 1 },
  { name: "kk", maxCount: 1 },
  { name: "incomeProof", maxCount: 1 },
]);

export const upload = (req: any, res: any, next: any) =>
  parser(req, res, (err: any) =>
    err ? res.status(400).json({ error: err.code === "LIMIT_FILE_SIZE" ? "Ukuran file maksimal 2 MB" : err.message }) : next()
  );
